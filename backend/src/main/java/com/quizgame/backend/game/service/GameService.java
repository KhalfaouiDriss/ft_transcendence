package com.quizgame.backend.game.service;

import com.quizgame.backend.category.entity.Category;
import com.quizgame.backend.category.repository.CategoryRepository;
import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.common.exception.ResourceNotFoundException;
import com.quizgame.backend.game.dto.*;
import com.quizgame.backend.game.entity.*;
import com.quizgame.backend.game.repository.GameAnswerRepository;
import com.quizgame.backend.game.repository.GameQuestionRepository;
import com.quizgame.backend.game.repository.GameRepository;
import com.quizgame.backend.leaderboard.service.PlayerStatsService;
import com.quizgame.backend.question.dto.AnswerOptionDto;
import com.quizgame.backend.question.dto.QuestionDto;
import com.quizgame.backend.question.entity.Answer;
import com.quizgame.backend.question.entity.Question;
import com.quizgame.backend.question.repository.AnswerRepository;
import com.quizgame.backend.question.service.QuestionService;
import com.quizgame.backend.room.entity.Room;
import com.quizgame.backend.room.entity.RoomParticipant;
import com.quizgame.backend.room.entity.RoomStatus;
import com.quizgame.backend.room.repository.RoomRepository;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
public class GameService {


	private final GameRepository gameRepository;
	private final GameQuestionRepository gameQuestionRepository;
	private final GameAnswerRepository gameAnswerRepository;
	private final AnswerRepository answerRepository;
	private final UserRepository userRepository;
	private final RoomRepository roomRepository;
	private final QuestionService questionService;
	private final PlayerStatsService playerStatsService;
	private final AppProperties appProperties;
	private final CategoryRepository categoryRepository;
	private final GameOrchestrator gameOrchestrator;

	public GameService(GameRepository gameRepository,
					   GameQuestionRepository gameQuestionRepository,
					   GameAnswerRepository gameAnswerRepository,
					   AnswerRepository answerRepository,
					   UserRepository userRepository,
					   RoomRepository roomRepository,
					   QuestionService questionService,
					   PlayerStatsService playerStatsService,
					   AppProperties appProperties,
					   CategoryRepository categoryRepository,
					   @org.springframework.context.annotation.Lazy GameOrchestrator gameOrchestrator) {
		this.gameRepository = gameRepository;
		this.gameQuestionRepository = gameQuestionRepository;
		this.gameAnswerRepository = gameAnswerRepository;
		this.answerRepository = answerRepository;
		this.userRepository = userRepository;
		this.roomRepository = roomRepository;
		this.questionService = questionService;
		this.playerStatsService = playerStatsService;
		this.appProperties = appProperties;
		this.categoryRepository = categoryRepository;
		this.gameOrchestrator = gameOrchestrator;
	}

	@Transactional
	public void createGameForRoom(Room room) {
		int questionsCount = room.getQuestionCount() != null && room.getQuestionCount() > 0
				? room.getQuestionCount()
				: (appProperties.getGame().getQuestionsPerGame() > 0 ? appProperties.getGame().getQuestionsPerGame() : 4);
		int timeLimit = appProperties.getGame().getAnswerTimeLimitSeconds() > 0
				? appProperties.getGame().getAnswerTimeLimitSeconds()
				: 30;

		String subcategory = room.getSubcategories() != null && !room.getSubcategories().isEmpty()
				? room.getSubcategories().get(0)
				: null;
		String categoryName = room.getCategory() != null ? room.getCategory() :
				(room.getCategoryEntity() != null ? room.getCategoryEntity().getName() : "General");

		List<Question> selectedQuestions = questionService.generateAndStoreQuestions(
				room.getCategoryEntity(), categoryName, subcategory, questionsCount);

		Game game = Game.builder()
				.room(room)
				.status(GameStatus.IN_PROGRESS)
				.startedAt(LocalDateTime.now())
				.gameQuestions(new ArrayList<>())
				.build();

		for (int i = 0; i < selectedQuestions.size(); i++) {
			GameQuestion gq = GameQuestion.builder()
					.game(game)
					.question(selectedQuestions.get(i))
					.orderIndex(i)
					.timeLimitSecs(timeLimit)
					.build();
			game.getGameQuestions().add(gq);
		}

		game = gameRepository.save(game);
		log.info("Created game {} for room {} with {} questions", game.getId(), room.getCode(),
				selectedQuestions.size());
	}

	@Transactional
	public GameStateDto getGameState(String roomCode, UUID userId) {
		Game game = gameRepository.findByRoomCode(roomCode)
				.orElseThrow(() -> new ResourceNotFoundException("Game not found for room code: " + roomCode));

		Room room = game.getRoom();
		if (userId != null) {
			boolean isParticipant = room.getParticipants().stream()
					.anyMatch(p -> p.getUser() != null && p.getUser().getId().equals(userId));
			if (!isParticipant)
				throw new IllegalStateException("User is not a participant in this room");
		}

		List<GameQuestion> questions = gameQuestionRepository.findByGameIdOrderByOrderIndexAsc(game.getId());
		int totalQuestions = questions.size();
		Integer activeIndex = (gameOrchestrator != null) ? gameOrchestrator.getActiveQuestionIndex(roomCode) : null;
		int currentQuestionIndex = (activeIndex != null) ? activeIndex : calculateCurrentQuestionIndex(game, questions);

		GameQuestion currentGq = (currentQuestionIndex < totalQuestions) ? questions.get(currentQuestionIndex) : null;
		QuestionDto questionDto = null;
		boolean hasAnsweredCurrent = false;
		UUID userSelectedAnswerId = null;
		boolean currentQuestionRevealed = false;
		UUID correctAnswerId = null;
		Integer timeRemaining = null;

		if (currentGq != null && game.getStatus() == GameStatus.IN_PROGRESS) {
			questionDto = toQuestionDto(currentGq.getQuestion());
			Optional<GameAnswer> existingAnswerOpt = gameAnswerRepository.findByGameQuestionIdAndUserId(currentGq.getId(), userId);
			if (existingAnswerOpt.isPresent()) {
				hasAnsweredCurrent = true;
				if (existingAnswerOpt.get().getAnswer() != null)
					userSelectedAnswerId = existingAnswerOpt.get().getAnswer().getId();
			}
			int participantCount = room.getParticipants() != null ? room.getParticipants().size() : 0;
			int answeredCount = gameAnswerRepository.findByGameQuestionId(currentGq.getId()).size();
			boolean allParticipantsAnswered = participantCount > 0 && answeredCount >= participantCount;
			currentQuestionRevealed = allParticipantsAnswered ||
					(gameOrchestrator != null && gameOrchestrator.isCurrentQuestionRevealed(roomCode));
			if (currentQuestionRevealed) {
				correctAnswerId = currentGq.getQuestion().getAnswers().stream()
						.filter(answer -> Boolean.TRUE.equals(answer.getIsCorrect()))
						.map(Answer::getId)
						.findFirst()
						.orElse(null);
			}
			timeRemaining = calculateTimeRemaining(game, currentGq, currentQuestionIndex);
		}

		List<GamePlayerScoreDto> playerScores = calculatePlayerScores(game, room.getParticipants());

		return GameStateDto.builder()
				.gameId(game.getId())
				.roomCode(roomCode)
				.status(game.getStatus().name())
				.currentQuestionIndex(currentQuestionIndex)
				.totalQuestions(totalQuestions)
				.currentQuestion(questionDto)
				.timeRemainingSeconds(timeRemaining)
				.hasUserAnsweredCurrentQuestion(hasAnsweredCurrent)
				.userSelectedAnswerId(userSelectedAnswerId)
				.currentQuestionRevealed(currentQuestionRevealed)
				.correctAnswerId(correctAnswerId)
				.playerScores(playerScores)
				.startedAt(game.getStartedAt())
				.endedAt(game.getEndedAt())
				.build();
	}

	@Transactional
	public AnswerSubmissionResponse submitAnswer(String roomCode, UUID userId, AnswerSubmissionRequest request) {
		return submitAnswer(roomCode, userId, request, null, 0);
	}

	@Transactional
	public AnswerSubmissionResponse submitAnswer(String roomCode, UUID userId, AnswerSubmissionRequest request,
												 Integer questionIndexOverride, Integer timeTakenMs) {
		Game game = gameRepository.findByRoomCode(roomCode)
				.orElseThrow(() -> new ResourceNotFoundException("Game not found for room code: " + roomCode));

		if (game.getStatus() != GameStatus.IN_PROGRESS)
			throw new IllegalStateException("Game is not in progress");

		Room room = game.getRoom();
		boolean isParticipant = room.getParticipants().stream()
				.anyMatch(p -> p.getUser().getId().equals(userId));
		if (!isParticipant)
			throw new IllegalStateException("User is not a participant in this room");

		List<GameQuestion> questions = gameQuestionRepository.findByGameIdOrderByOrderIndexAsc(game.getId());
		int currentQuestionIndex = (questionIndexOverride != null) ? questionIndexOverride
				: calculateCurrentQuestionIndex(game, questions);

		if (currentQuestionIndex >= questions.size())
			throw new IllegalStateException("All questions have already ended for this game");

		GameQuestion currentGq = questions.get(currentQuestionIndex);

		Optional<GameAnswer> existingAnswer = gameAnswerRepository.findByGameQuestionIdAndUserId(currentGq.getId(),
				userId);
		if (existingAnswer.isPresent())
			throw new IllegalStateException("You have already submitted an answer for this question");

		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));

		Answer selectedAnswer = null;
		boolean isCorrect = false;
		int pointsEarned = 0;

		if (request.getAnswerId() != null) {
			selectedAnswer = answerRepository.findById(request.getAnswerId())
					.orElseThrow(
							() -> new ResourceNotFoundException("Answer not found with ID: " + request.getAnswerId()));

			if (!selectedAnswer.getQuestion().getId().equals(currentGq.getQuestion().getId()))
				throw new IllegalArgumentException("Selected answer does not belong to the current question");

			isCorrect = Boolean.TRUE.equals(selectedAnswer.getIsCorrect());
			pointsEarned = isCorrect ? (appProperties.getGame().getPointsPerCorrectAnswer() > 0
					? appProperties.getGame().getPointsPerCorrectAnswer()
					: 100) : 0;
		}

		GameAnswer gameAnswer = GameAnswer.builder()
				.gameQuestion(currentGq)
				.user(user)
				.answer(selectedAnswer)
				.isCorrect(isCorrect)
				.pointsEarned(pointsEarned)
				.timeTakenMs(timeTakenMs != null ? timeTakenMs : 0)
				.build();

		gameAnswerRepository.save(gameAnswer);
		log.info("User {} answered question {} in game {}: correct={}, points={}",
				userId, currentGq.getQuestion().getId(), game.getId(), isCorrect, pointsEarned);

		Answer correctAnswer = currentGq.getQuestion().getAnswers().stream()
				.filter(a -> Boolean.TRUE.equals(a.getIsCorrect()))
				.findFirst()
				.orElse(null);

		int userTotalScore = calculateUserTotalScore(game.getId(), userId);

		return AnswerSubmissionResponse.builder()
				.isCorrect(isCorrect)
				.pointsEarned(pointsEarned)
				.correctAnswerId(correctAnswer != null ? correctAnswer.getId() : null)
				.correctAnswerContent(correctAnswer != null ? correctAnswer.getContent() : null)
				.userTotalScore(userTotalScore)
				.isGameFinished(game.getStatus() == GameStatus.FINISHED)
				.build();
	}

	@Transactional
	public void finishGameByRoomCode(String roomCode) {
		gameRepository.findByRoomCode(roomCode).ifPresent(this::finishGame);
	}

	@Transactional
	public void handlePlayerLeft(String roomCode, UUID userId) {
		gameRepository.findByRoomCode(roomCode).ifPresent(game -> {
			List<GameAnswer> answers = gameAnswerRepository.findByGameIdAndUserId(game.getId(), userId);
			if (answers != null && !answers.isEmpty()) {
				gameAnswerRepository.deleteAll(answers);
				log.info("Deleted {} answers for user {} who left active game {}", answers.size(), userId, game.getId());
			}
			if (gameOrchestrator != null)
				gameOrchestrator.handlePlayerLeft(roomCode, userId);
		});
	}

	private void finishGame(Game game) {
		if (game.getStatus() == GameStatus.FINISHED)
			return;
		game.setStatus(GameStatus.FINISHED);
		game.setEndedAt(LocalDateTime.now());
		game.getRoom().setStatus(RoomStatus.FINISHED);
		gameRepository.save(game);
		roomRepository.save(game.getRoom());

		List<RoomParticipant> participants = game.getRoom().getParticipants();
		Map<User, Integer> scoresMap = new HashMap<>();
		Map<UUID, Integer> previousRanks = new HashMap<>();

		if (participants != null) {
			for (RoomParticipant p : participants) {
				if (p.getUser() != null) {
					scoresMap.put(p.getUser(), 0);
					previousRanks.put(
							p.getUser().getId(),
							playerStatsService.getCurrentGlobalRankIfRanked(p.getUser().getId()));
				}
			}
		}
		List<GameAnswer> allAnswers = gameAnswerRepository.findByGameId(game.getId());
		if (allAnswers != null) {
			for (GameAnswer ga : allAnswers) {
				if (ga.getUser() != null && scoresMap.containsKey(ga.getUser()))
					scoresMap.merge(ga.getUser(), ga.getPointsEarned(), Integer::sum);
			}
		}
		Category categoryEntity = game.getRoom().getCategoryEntity();
		if (categoryEntity == null && game.getRoom().getCategory() != null && categoryRepository != null) {
			String catStr = game.getRoom().getCategory().trim();
			String slugCat = catStr.toLowerCase().replace(" ", "-");
			categoryEntity = categoryRepository.findBySlugIgnoreCaseOrNameIgnoreCase(catStr, catStr)
					.or(() -> categoryRepository.findBySlugIgnoreCaseOrNameIgnoreCase(slugCat, slugCat))
					.or(() -> categoryRepository.findAll().stream()
							.filter(c -> c.getName().equalsIgnoreCase(catStr) ||
									c.getSlug().equalsIgnoreCase(slugCat) ||
									c.getName().toLowerCase().contains(catStr.toLowerCase()) ||
									catStr.toLowerCase().contains(c.getName().toLowerCase()))
							.findFirst())
					.orElse(null);
		}

		playerStatsService.recordGameResults(scoresMap, categoryEntity);
		if (participants != null) {
			for (RoomParticipant participant : participants) {
				if (participant.getUser() == null)
					continue;
				UUID participantUserId = participant.getUser().getId();
				participant.setPreviousGlobalRank(previousRanks.get(participantUserId));
				participant.setNewGlobalRank(
						playerStatsService.getCurrentGlobalRank(participantUserId));
			}
			roomRepository.save(game.getRoom());
		}
		log.info("Game {} finished for room {}. Denormalized stats updated.", game.getId(), game.getRoom().getCode());
	}

	private int calculateCurrentQuestionIndex(Game game, List<GameQuestion> questions) {
		if (questions.isEmpty())
			return 0;
		if (game.getStatus() == GameStatus.FINISHED)
			return questions.size();

		for (int i = 0; i < questions.size(); i++) {
			GameQuestion gq = questions.get(i);
			int answeredCount = gameAnswerRepository.findByGameQuestionId(gq.getId()).size();
			int totalParticipants = (game.getRoom() != null && game.getRoom().getParticipants() != null)
					? game.getRoom().getParticipants().size()
					: 1;
			if (answeredCount < totalParticipants)
				return i;
		}
		return Math.max(0, questions.size() - 1);
	}

	private Integer calculateTimeRemaining(Game game, GameQuestion gq, int questionIndex) {
		long secondsElapsed = Duration.between(game.getStartedAt(), LocalDateTime.now()).getSeconds();
		long questionStartTime = (long) questionIndex * gq.getTimeLimitSecs();
		long remaining = gq.getTimeLimitSecs() - (secondsElapsed - questionStartTime);
		return (int) Math.max(0, remaining);
	}

	private List<GamePlayerScoreDto> calculatePlayerScores(Game game, List<RoomParticipant> participants) {
		List<GameAnswer> allAnswers = gameAnswerRepository.findByGameId(game.getId());
		Map<UUID, Integer> scoreByUser = allAnswers.stream()
				.collect(Collectors.groupingBy(
						ga -> ga.getUser().getId(),
						Collectors.summingInt(GameAnswer::getPointsEarned)));

		return participants.stream()
				.map(p -> GamePlayerScoreDto.builder()
						.userId(p.getUser().getId())
						.nickname(p.getUser().getNickname())
						.avatarUrl(p.getUser().getAvatarUrl())
						.score(scoreByUser.getOrDefault(p.getUser().getId(), 0))
						.build())
				.sorted(Comparator.comparingInt(GamePlayerScoreDto::getScore).reversed())
				.collect(Collectors.toList());
	}

	private int calculateUserTotalScore(UUID gameId, UUID userId) {
		List<GameAnswer> userAnswers = gameAnswerRepository.findByGameIdAndUserId(gameId, userId);
		return userAnswers.stream().mapToInt(GameAnswer::getPointsEarned).sum();
	}

	private QuestionDto toQuestionDto(Question question) {
		List<AnswerOptionDto> answerOptions = question.getAnswers().stream()
				.map(a -> AnswerOptionDto.builder()
						.id(a.getId())
						.content(a.getContent())
						.build())
				.collect(Collectors.toList());

		return QuestionDto.builder()
				.id(question.getId())
				.content(question.getContent())
				.answers(answerOptions)
				.build();
	}
}
