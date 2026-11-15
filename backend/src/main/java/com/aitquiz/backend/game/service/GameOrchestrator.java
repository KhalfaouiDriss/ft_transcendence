package com.aitquiz.backend.game.service;

import com.aitquiz.backend.common.config.AppProperties;
import com.aitquiz.backend.game.dto.AnswerSubmissionRequest;
import com.aitquiz.backend.game.dto.AnswerSubmissionResponse;
import com.aitquiz.backend.game.dto.GamePlayerScoreDto;
import com.aitquiz.backend.game.dto.GameStateDto;
import com.aitquiz.backend.game.entity.Game;
import com.aitquiz.backend.game.entity.GameQuestion;
import com.aitquiz.backend.game.repository.GameQuestionRepository;
import com.aitquiz.backend.game.repository.GameRepository;
import com.aitquiz.backend.question.dto.QuestionDto;
import com.aitquiz.backend.question.service.QuestionDtoMapper;
import com.aitquiz.backend.question.entity.Answer;
import com.aitquiz.backend.room.dto.RoomDto;
import com.aitquiz.backend.room.service.RoomService;
import com.aitquiz.backend.websocket.dto.GameEventType;
import com.aitquiz.backend.websocket.dto.QuestionBroadcastDto;
import com.aitquiz.backend.websocket.dto.ScoreboardBroadcastDto;
import com.aitquiz.backend.websocket.publisher.GameEventPublisher;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ScheduledFuture;

@Service
@Slf4j
public class GameOrchestrator {

	private final GameService gameService;
	private final RoomService roomService;
	private final GameRepository gameRepository;
	private final GameQuestionRepository gameQuestionRepository;
	private final GameEventPublisher eventPublisher;
	private final ThreadPoolTaskScheduler gameScheduler;
	private final QuestionDtoMapper questionDtoMapper;
	private final AppProperties appProperties;
	private final GameOrchestrator self;
	private final Map<String, ActiveGameSession> activeSessions = new ConcurrentHashMap<>();

	public GameOrchestrator(GameService gameService,
							RoomService roomService,
							GameRepository gameRepository,
							GameQuestionRepository gameQuestionRepository,
							GameEventPublisher eventPublisher,
							ThreadPoolTaskScheduler gameScheduler,
							QuestionDtoMapper questionDtoMapper,
							AppProperties appProperties,
							@Lazy GameOrchestrator self) {
		this.gameService = gameService;
		this.roomService = roomService;
		this.gameRepository = gameRepository;
		this.gameQuestionRepository = gameQuestionRepository;
		this.eventPublisher = eventPublisher;
		this.gameScheduler = gameScheduler;
		this.questionDtoMapper = questionDtoMapper;
		this.appProperties = appProperties;
		this.self = self;
	}

	public synchronized void startGame(String roomCode, UUID hostId) {

		log.info("Orchestrating game start for room {} requested by host {}", roomCode, hostId);
		RoomDto roomDto = roomService.startRoom(roomCode, hostId);
		if (activeSessions.containsKey(roomCode)) {
			log.info("Game session for room {} is already active; ignoring duplicate start request", roomCode);
			return;
		}

		Game game = gameRepository.findByRoomCode(roomCode)
				.orElseThrow(() -> new IllegalStateException("Game entity missing for started room: " + roomCode));

		List<GameQuestion> questions = gameQuestionRepository.findByGameIdWithQuestionsAndAnswers(game.getId());
		int totalQuestions = questions.size();

		ActiveGameSession session = new ActiveGameSession(game.getId(), totalQuestions);
		activeSessions.put(roomCode, session);
		eventPublisher.publishRoomState(roomCode, GameEventType.GAME_STARTED, roomDto);
		ScheduledFuture<?> startTimer = gameScheduler.schedule(
				() -> self.scheduleQuestion(roomCode, 0),
				Instant.now().plusSeconds(2));
		session.setScheduledTimer(startTimer);
	}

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
			List<GameQuestion> questions = gameQuestionRepository
					.findByGameIdWithQuestionsAndAnswers(session.getGameId());
			if (questionIndex >= questions.size()) {
				self.finishGame(roomCode);
				return;
			}
			GameQuestion gq = questions.get(questionIndex);
			int timeLimit = gq.getTimeLimitSecs();
			QuestionDto questionDto = questionDtoMapper.toDto(gq.getQuestion());
			long nowMs = System.currentTimeMillis();
			session.setCurrentQuestionIndex(questionIndex);
			session.getSubmittedUserIds().clear();
			session.setQuestionActive(true);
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
		if (session == null)
			throw new IllegalStateException("Live game session is unavailable for room: " + roomCode);

		AnswerSubmissionRequest request = new AnswerSubmissionRequest();
		request.setAnswerId(answerId);

		synchronized (session) {
			if (!session.isQuestionActive())
				throw new IllegalStateException("The current question is not accepting answers");

			int activeIndex = session.getCurrentQuestionIndex();
			long elapsedMs = Math.max(0, System.currentTimeMillis() - session.getQuestionStartedAtEpochMs());
			int timeTakenMs = (int) Math.min(Integer.MAX_VALUE, elapsedMs);
			AnswerSubmissionResponse response = gameService.submitAnswer(
					roomCode, userId, request, activeIndex, timeTakenMs);

			session.getSubmittedUserIds().add(userId);
			RoomDto roomDetails = roomService.getRoomDetails(roomCode);
			int expectedParticipants = Math.max(1, roomDetails.getCurrentPlayersCount());
			if (session.getSubmittedUserIds().size() >= expectedParticipants) {
				log.info("All {} participants submitted answers for question {} in room {}. Advancing early.",
						expectedParticipants, activeIndex, roomCode);
				session.setQuestionActive(false);
				session.cancelTimer();
				gameScheduler.schedule(
						() -> self.advanceQuestionOrScore(roomCode, activeIndex),
						Instant.now().plusMillis(1000));
			}
			return response;
		}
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
				gameScheduler.schedule(() -> self.finishGame(roomCode),
						Instant.now().plusSeconds(appProperties.getGame().getFinalScoreboardDisplaySeconds()));
			} else {
				gameScheduler.schedule(() -> self.scheduleQuestion(roomCode, questionIndex + 1),
						Instant.now().plusSeconds(appProperties.getGame().getScoreboardDisplaySeconds()));
			}
		}
	}

	@Transactional
	public void finishGame(String roomCode) {
		ActiveGameSession session = activeSessions.remove(roomCode);
		if (session != null)
			session.cancelTimer();
		gameService.finishGameByRoomCode(roomCode);

		log.info("Game finished for room {}", roomCode);
		eventPublisher.publishRoomState(roomCode, GameEventType.GAME_FINISHED, null);
		eventPublisher.publishPublicRoomsUpdate();
	}

	public boolean isCurrentQuestionRevealed(String roomCode) {
		ActiveGameSession session = activeSessions.get(roomCode);
		return session != null
				&& session.getQuestionStartedAtEpochMs() > 0
				&& !session.isQuestionActive();
	}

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
			QuestionDto questionDto = questionDtoMapper.toDto(gq.getQuestion());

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

}
