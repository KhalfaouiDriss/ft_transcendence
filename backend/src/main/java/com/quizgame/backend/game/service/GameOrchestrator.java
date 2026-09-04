package com.quizgame.backend.game.service;

import com.quizgame.backend.game.dto.AnswerSubmissionRequest;
import com.quizgame.backend.game.dto.AnswerSubmissionResponse;
import com.quizgame.backend.game.dto.GamePlayerScoreDto;
import com.quizgame.backend.game.dto.GameStateDto;
import com.quizgame.backend.game.entity.Game;
import com.quizgame.backend.game.entity.GameQuestion;
import com.quizgame.backend.game.entity.GameStatus;
import com.quizgame.backend.game.repository.GameQuestionRepository;
import com.quizgame.backend.game.repository.GameRepository;
import com.quizgame.backend.question.dto.QuestionDto;
import com.quizgame.backend.question.entity.Answer;
import com.quizgame.backend.room.dto.RoomDto;
import com.quizgame.backend.room.service.RoomService;
import com.quizgame.backend.websocket.dto.GameEventType;
import com.quizgame.backend.websocket.dto.QuestionBroadcastDto;
import com.quizgame.backend.websocket.dto.ScoreboardBroadcastDto;
import com.quizgame.backend.websocket.publisher.GameEventPublisher;
import lombok.Getter;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ScheduledFuture;

/**
 * Real-time game orchestrator.
 * Manages server-authoritative question countdown timers, question transitions,
 * score updates, and broadcasts STOMP events via GameEventPublisher.
 *
 * IMPORTANT: All scheduler callbacks (scheduleQuestion, handleQuestionTimeout,
 * advanceQuestionOrScore, finishGame) run on the gameScheduler thread pool,
 * which is OUTSIDE the web request thread. They must be @Transactional so that
 * a Hibernate session exists when accessing lazy-loaded entity associations.
 * Additionally, repository queries use JOIN FETCH to eagerly load the full
 * Question -> Answers graph to avoid LazyInitializationException.
 */
@Service
@Slf4j
public class GameOrchestrator {


	private final GameService gameService;
	private final RoomService roomService;
	private final GameRepository gameRepository;
	private final GameQuestionRepository gameQuestionRepository;
	private final GameEventPublisher eventPublisher;
	private final ThreadPoolTaskScheduler gameScheduler;

	/**
	 * Self-injected proxy to allow @Transactional to work on internal method calls.
	 */
	private final GameOrchestrator self;

	private final Map<String, ActiveGameSession> activeSessions = new ConcurrentHashMap<>();

	public GameOrchestrator(GameService gameService,
							RoomService roomService,
							GameRepository gameRepository,
							GameQuestionRepository gameQuestionRepository,
							GameEventPublisher eventPublisher,
							ThreadPoolTaskScheduler gameScheduler,
							@org.springframework.context.annotation.Lazy GameOrchestrator self) {
		this.gameService = gameService;
		this.roomService = roomService;
		this.gameRepository = gameRepository;
		this.gameQuestionRepository = gameQuestionRepository;
		this.eventPublisher = eventPublisher;
		this.gameScheduler = gameScheduler;
		// Lazy self-reference to ensure @Transactional proxy is used for scheduler
		// callbacks
		this.self = self;
	}

	public synchronized void startGame(String roomCode, UUID hostId) {
		log.info("Orchestrating game start for room {} requested by host {}", roomCode, hostId);
		RoomDto roomDto = roomService.startRoom(roomCode, hostId);

		Game game = gameRepository.findByRoomCode(roomCode)
				.orElseThrow(() -> new IllegalStateException("Game entity missing for started room: " + roomCode));

		List<GameQuestion> questions = gameQuestionRepository.findByGameIdWithQuestionsAndAnswers(game.getId());
		int totalQuestions = questions.size();

		ActiveGameSession session = new ActiveGameSession(roomCode, game.getId(), totalQuestions);
		activeSessions.put(roomCode, session);
		eventPublisher.publishRoomState(roomCode, GameEventType.GAME_STARTED, roomDto);
		ScheduledFuture<?> startTimer = gameScheduler.schedule(() -> self.scheduleQuestion(roomCode, 0),
				Instant.now().plusSeconds(2));
		session.setScheduledTimer(startTimer);
	}

	/**
	 * Loads the question for the given index and broadcasts it to all subscribers.
	 * Runs on the scheduler thread pool — @Transactional ensures a Hibernate
	 * session exists.
	 */
	@Transactional(readOnly = true)
	public void scheduleQuestion(String roomCode, int questionIndex) {
		ActiveGameSession session = activeSessions.get(roomCode);
		if (session == null) {
			log.warn("Cannot schedule question for inactive game session in room {}", roomCode);
			return;
		}

		synchronized (session) {
			if (questionIndex >= session.getTotalQuestions()) {
				self.finishGame(roomCode);
				return;
			}
			session.setCurrentQuestionIndex(questionIndex);
			session.getSubmittedUserIds().clear();
			session.setQuestionActive(true);
			List<GameQuestion> questions = gameQuestionRepository
					.findByGameIdWithQuestionsAndAnswers(session.getGameId());
			if (questionIndex >= questions.size()) {
				self.finishGame(roomCode);
				return;
			}
			GameQuestion gq = questions.get(questionIndex);
			int timeLimit = gq.getTimeLimitSecs();
			QuestionDto questionDto = toQuestionDto(gq);
			long nowMs = System.currentTimeMillis();
			session.setQuestionStartedAtEpochMs(nowMs);
			session.setCurrentTimeLimitSecs(timeLimit);

			QuestionBroadcastDto broadcastDto = QuestionBroadcastDto.builder()
					.questionIndex(questionIndex)
					.totalQuestions(session.getTotalQuestions())
					.question(questionDto)
					.timeRemainingSeconds(timeLimit)
					.timeLimitSeconds(timeLimit)
					.questionStartedAtEpochMs(nowMs)
					.build();

			eventPublisher.publishQuestion(roomCode, broadcastDto);
			log.info("Published question {}/{} for room {}", questionIndex + 1, session.getTotalQuestions(), roomCode);

			ScheduledFuture<?> timerTask = gameScheduler.schedule(
					() -> self.handleQuestionTimeout(roomCode, questionIndex),
					Instant.now().plusSeconds(timeLimit));
			session.setScheduledTimer(timerTask);
		}
	}

	public AnswerSubmissionResponse submitAnswer(String roomCode, UUID userId, UUID answerId) {
		ActiveGameSession session = activeSessions.get(roomCode);
		AnswerSubmissionRequest request = new AnswerSubmissionRequest();
		request.setAnswerId(answerId);

		int activeIndex = session != null ? session.getCurrentQuestionIndex() : 0;
		int timeTakenMs = 0;
		if (session != null && session.getQuestionStartedAtEpochMs() > 0) {
			timeTakenMs = (int) (System.currentTimeMillis() - session.getQuestionStartedAtEpochMs());
		}

		AnswerSubmissionResponse response = gameService.submitAnswer(roomCode, userId, request, activeIndex, timeTakenMs);

		if (session != null) {
			synchronized (session) {
				if (session.isQuestionActive()) {
					session.getSubmittedUserIds().add(userId);
					RoomDto roomDetails = roomService.getRoomDetails(roomCode);

					int expectedParticipants = Math.max(1, roomDetails.getCurrentPlayersCount());
					if (session.getSubmittedUserIds().size() >= expectedParticipants) {
						log.info("All {} participants submitted answers for question {} in room {}. Advancing early.",
								expectedParticipants, session.getCurrentQuestionIndex(), roomCode);
						session.setQuestionActive(false);
						session.cancelTimer();
						int currentIndex = session.getCurrentQuestionIndex();
						gameScheduler.schedule(
								() -> self.advanceQuestionOrScore(roomCode, currentIndex),
								Instant.now().plusMillis(1000));
					}
				}
			}
		}
		return response;
	}

	public void handlePlayerLeft(String roomCode, UUID userId) {
		ActiveGameSession session = activeSessions.get(roomCode);
		if (session == null)
			return;

		synchronized (session) {
			session.getSubmittedUserIds().remove(userId);
			if (session.isQuestionActive()) {
				RoomDto roomDetails = roomService.getRoomDetails(roomCode);
				int expectedParticipants = roomDetails != null ? roomDetails.getCurrentPlayersCount() : 0;
				if (expectedParticipants > 0 && session.getSubmittedUserIds().size() >= expectedParticipants) {
					log.info("After player {} left, all {} remaining participants have submitted for question {} in room {}. Advancing early.",
							userId, expectedParticipants, session.getCurrentQuestionIndex(), roomCode);
					session.setQuestionActive(false);
					session.cancelTimer();
					int currentIndex = session.getCurrentQuestionIndex();
					gameScheduler.schedule(
							() -> self.advanceQuestionOrScore(roomCode, currentIndex),
							Instant.now().plusMillis(1000));
				}
			}
		}
	}

	/**
	 * Runs on the scheduler thread pool — @Transactional ensures a Hibernate
	 * session exists.
	 */
	@Transactional(readOnly = true)
	public void handleQuestionTimeout(String roomCode, int questionIndex) {
		ActiveGameSession session = activeSessions.get(roomCode);
		if (session == null)
			return;

		synchronized (session) {
			if (session.isQuestionActive() && session.getCurrentQuestionIndex() == questionIndex) {
				log.info("Question {} timed out for room {}", questionIndex, roomCode);
				session.setQuestionActive(false);
				self.advanceQuestionOrScore(roomCode, questionIndex);
			}
		}
	}

	/**
	 * Publishes score updates and schedules the next question or game finish.
	 * Runs on the scheduler thread pool — @Transactional ensures a Hibernate
	 * session exists.
	 */
	@Transactional(readOnly = true)
	public void advanceQuestionOrScore(String roomCode, int questionIndex) {
		ActiveGameSession session = activeSessions.get(roomCode);
		if (session == null)
			return;

		synchronized (session) {
			session.setQuestionActive(false);
			session.cancelTimer();

			List<GameQuestion> questions = gameQuestionRepository
					.findByGameIdWithQuestionsAndAnswers(session.getGameId());
			if (questionIndex >= questions.size()) {
				self.finishGame(roomCode);
				return;
			}

			GameQuestion currentGq = questions.get(questionIndex);
			Answer correctAnswer = currentGq.getQuestion().getAnswers().stream()
					.filter(a -> Boolean.TRUE.equals(a.getIsCorrect()))
					.findFirst()
					.orElse(null);
			RoomDto roomDto = roomService.getRoomDetails(roomCode);
			UUID sampleUserId = roomDto.getHostId();
			GameStateDto gameState = gameService.getGameState(roomCode, sampleUserId);
			List<GamePlayerScoreDto> scores = gameState.getPlayerScores();
			boolean isFinalQuestion = (questionIndex + 1 >= session.getTotalQuestions());
			ScoreboardBroadcastDto scoreboardDto = ScoreboardBroadcastDto.builder()
					.questionIndex(questionIndex)
					.correctAnswerId(correctAnswer != null ? correctAnswer.getId() : null)
					.correctAnswerContent(correctAnswer != null ? correctAnswer.getContent() : null)
					.playerScores(scores)
					.isFinal(isFinalQuestion)
					.build();

			eventPublisher.publishScores(roomCode, scoreboardDto);

			if (isFinalQuestion) {
				gameScheduler.schedule(() -> self.finishGame(roomCode), Instant.now().plusSeconds(3));
			} else {
				gameScheduler.schedule(() -> self.scheduleQuestion(roomCode, questionIndex + 1),
						Instant.now().plusSeconds(4));
			}
		}
	}

	@Transactional
	public void finishGame(String roomCode) {
		ActiveGameSession session = activeSessions.remove(roomCode);
		if (session != null)
			session.cancelTimer();
		gameService.finishGameByRoomCode(roomCode);

		RoomDto roomDto = roomService.getRoomDetails(roomCode);
		log.info("Game finished for room {}", roomCode);
		eventPublisher.publishRoomState(roomCode, GameEventType.GAME_FINISHED, roomDto);
		eventPublisher.publishPublicRoomsUpdate();
	}

	public Integer getActiveQuestionIndex(String roomCode) {
		ActiveGameSession session = activeSessions.get(roomCode);
		return session != null ? session.getCurrentQuestionIndex() : null;
	}

	/**
	 * Indicates that the current question has stopped accepting answers and its
	 * result can be restored by a client that reconnects after a refresh.
	 */
	public boolean isCurrentQuestionRevealed(String roomCode) {
		ActiveGameSession session = activeSessions.get(roomCode);
		return session != null
				&& session.getQuestionStartedAtEpochMs() > 0
				&& !session.isQuestionActive();
	}

	/**
	 * Returns the current live game state for a room from the in-memory session.
	 * Used by the REST /game endpoint so that clients can rejoin mid-game
	 * (e.g. after page refresh) and see the correct question + timer.
	 */
	@Transactional(readOnly = true)
	public QuestionBroadcastDto getCurrentState(String roomCode) {
		ActiveGameSession session = activeSessions.get(roomCode);
		if (session == null) return null;

		synchronized (session) {
			int idx = session.getCurrentQuestionIndex();
			List<GameQuestion> questions = gameQuestionRepository
					.findByGameIdWithQuestionsAndAnswers(session.getGameId());
			if (idx >= questions.size()) return null;

			GameQuestion gq = questions.get(idx);
			QuestionDto questionDto = toQuestionDto(gq);

			long elapsedMs = System.currentTimeMillis() - session.getQuestionStartedAtEpochMs();
			int remaining = session.isQuestionActive()
					? Math.max(0, session.getCurrentTimeLimitSecs() - (int)(elapsedMs / 1000))
					: 0;

			return QuestionBroadcastDto.builder()
					.questionIndex(idx)
					.totalQuestions(session.getTotalQuestions())
					.question(questionDto)
					.timeRemainingSeconds(remaining)
					.timeLimitSeconds(session.getCurrentTimeLimitSecs())
					.questionStartedAtEpochMs(session.getQuestionStartedAtEpochMs())
					.build();
		}
	}

	private QuestionDto toQuestionDto(GameQuestion gq) {
		List<com.quizgame.backend.question.dto.AnswerOptionDto> answerOptions = gq.getQuestion().getAnswers().stream()
				.map(a -> com.quizgame.backend.question.dto.AnswerOptionDto.builder()
						.id(a.getId())
						.content(a.getContent())
						.build())
				.toList();
		return QuestionDto.builder()
				.id(gq.getQuestion().getId())
				.content(gq.getQuestion().getContent())
				.answers(answerOptions)
				.build();
	}

	private static class ActiveGameSession {
		@Getter
		private final String roomCode;
		@Getter
		private final UUID gameId;
		@Getter
		private final int totalQuestions;
		@Getter
		@Setter
		private int currentQuestionIndex = 0;
		@Getter
		@Setter
		private boolean questionActive = false;
		@Getter
		private final Set<UUID> submittedUserIds = Collections.synchronizedSet(new HashSet<>());
		private ScheduledFuture<?> scheduledTimer;
		@Getter
		@Setter
		private long questionStartedAtEpochMs = 0;
		@Getter
		@Setter
		private int currentTimeLimitSecs = 30;

		public ActiveGameSession(String roomCode, UUID gameId, int totalQuestions) {
			this.roomCode = roomCode;
			this.gameId = gameId;
			this.totalQuestions = totalQuestions;
		}

		public void setScheduledTimer(ScheduledFuture<?> scheduledTimer) {
			cancelTimer();
			this.scheduledTimer = scheduledTimer;
		}

		public void cancelTimer() {
			if (scheduledTimer != null && !scheduledTimer.isDone()) {
				scheduledTimer.cancel(false);
			}
		}
	}
}