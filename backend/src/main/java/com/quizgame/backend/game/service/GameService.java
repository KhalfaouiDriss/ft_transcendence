package com.quizgame.backend.game.service;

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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class GameService {

    private static final Logger log = LoggerFactory.getLogger(GameService.class);

    private final GameRepository gameRepository;
    private final GameQuestionRepository gameQuestionRepository;
    private final GameAnswerRepository gameAnswerRepository;
    private final AnswerRepository answerRepository;
    private final UserRepository userRepository;
    private final RoomRepository roomRepository;
    private final QuestionService questionService;
    private final PlayerStatsService playerStatsService;
    private final AppProperties appProperties;

    public GameService(GameRepository gameRepository,
                       GameQuestionRepository gameQuestionRepository,
                       GameAnswerRepository gameAnswerRepository,
                       AnswerRepository answerRepository,
                       UserRepository userRepository,
                       RoomRepository roomRepository,
                       QuestionService questionService,
                       PlayerStatsService playerStatsService,
                       AppProperties appProperties) {
        this.gameRepository = gameRepository;
        this.gameQuestionRepository = gameQuestionRepository;
        this.gameAnswerRepository = gameAnswerRepository;
        this.answerRepository = answerRepository;
        this.userRepository = userRepository;
        this.roomRepository = roomRepository;
        this.questionService = questionService;
        this.playerStatsService = playerStatsService;
        this.appProperties = appProperties;
    }

    @Transactional
    public Game createGameForRoom(Room room) {
        int questionsCount = appProperties.getGame().getQuestionsPerGame() > 0 
                ? appProperties.getGame().getQuestionsPerGame() : 4;
        int timeLimit = appProperties.getGame().getAnswerTimeLimitSeconds() > 0 
                ? appProperties.getGame().getAnswerTimeLimitSeconds() : 30;

        List<Question> selectedQuestions = questionService.getRandomQuestions(room.getCategoryEntity(), questionsCount);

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
        log.info("Created game {} for room {} with {} questions", game.getId(), room.getCode(), selectedQuestions.size());
        return game;
    }

    @Transactional
    public GameStateDto getGameState(String roomCode, UUID userId) {
        Game game = gameRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Game not found for room code: " + roomCode));

        Room room = game.getRoom();
        boolean isParticipant = room.getParticipants().stream()
                .anyMatch(p -> p.getUser().getId().equals(userId));
        if (!isParticipant) {
            throw new IllegalStateException("User is not a participant in this room");
        }

        checkAndAutoAdvanceOrFinish(game);

        List<GameQuestion> questions = gameQuestionRepository.findByGameIdOrderByOrderIndexAsc(game.getId());
        int totalQuestions = questions.size();
        int currentQuestionIndex = calculateCurrentQuestionIndex(game, questions);

        GameQuestion currentGq = (currentQuestionIndex < totalQuestions) ? questions.get(currentQuestionIndex) : null;
        QuestionDto questionDto = null;
        boolean hasAnsweredCurrent = false;
        Integer timeRemaining = null;

        if (currentGq != null && game.getStatus() == GameStatus.IN_PROGRESS) {
            questionDto = toQuestionDto(currentGq.getQuestion());
            hasAnsweredCurrent = gameAnswerRepository.findByGameQuestionIdAndUserId(currentGq.getId(), userId).isPresent();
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
                .playerScores(playerScores)
                .startedAt(game.getStartedAt())
                .endedAt(game.getEndedAt())
                .build();
    }

    @Transactional
    public AnswerSubmissionResponse submitAnswer(String roomCode, UUID userId, AnswerSubmissionRequest request) {
        Game game = gameRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Game not found for room code: " + roomCode));

        if (game.getStatus() != GameStatus.IN_PROGRESS) {
            throw new IllegalStateException("Game is not in progress");
        }

        Room room = game.getRoom();
        boolean isParticipant = room.getParticipants().stream()
                .anyMatch(p -> p.getUser().getId().equals(userId));
        if (!isParticipant) {
            throw new IllegalStateException("User is not a participant in this room");
        }

        List<GameQuestion> questions = gameQuestionRepository.findByGameIdOrderByOrderIndexAsc(game.getId());
        int currentQuestionIndex = calculateCurrentQuestionIndex(game, questions);

        if (currentQuestionIndex >= questions.size()) {
            throw new IllegalStateException("All questions have already ended for this game");
        }

        GameQuestion currentGq = questions.get(currentQuestionIndex);

        Optional<GameAnswer> existingAnswer = gameAnswerRepository.findByGameQuestionIdAndUserId(currentGq.getId(), userId);
        if (existingAnswer.isPresent()) {
            throw new IllegalStateException("You have already submitted an answer for this question");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Answer selectedAnswer = null;
        boolean isCorrect = false;
        int pointsEarned = 0;

        if (request.getAnswerId() != null) {
            selectedAnswer = answerRepository.findById(request.getAnswerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Answer not found with ID: " + request.getAnswerId()));

            if (!selectedAnswer.getQuestion().getId().equals(currentGq.getQuestion().getId())) {
                throw new IllegalArgumentException("Selected answer does not belong to the current question");
            }

            isCorrect = Boolean.TRUE.equals(selectedAnswer.getIsCorrect());
            pointsEarned = isCorrect ? (appProperties.getGame().getPointsPerCorrectAnswer() > 0 
                    ? appProperties.getGame().getPointsPerCorrectAnswer() : 100) : 0;
        }

        GameAnswer gameAnswer = GameAnswer.builder()
                .gameQuestion(currentGq)
                .user(user)
                .answer(selectedAnswer)
                .isCorrect(isCorrect)
                .pointsEarned(pointsEarned)
                .build();

        gameAnswerRepository.save(gameAnswer);
        log.info("User {} answered question {} in game {}: correct={}, points={}",
                userId, currentGq.getQuestion().getId(), game.getId(), isCorrect, pointsEarned);

        // Find the correct answer for response
        Answer correctAnswer = currentGq.getQuestion().getAnswers().stream()
                .filter(a -> Boolean.TRUE.equals(a.getIsCorrect()))
                .findFirst()
                .orElse(null);

        // Check if game finish condition met
        checkAndAutoAdvanceOrFinish(game);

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

    private void checkAndAutoAdvanceOrFinish(Game game) {
        if (game.getStatus() == GameStatus.FINISHED) {
            return;
        }

        List<GameQuestion> questions = gameQuestionRepository.findByGameIdOrderByOrderIndexAsc(game.getId());
        List<RoomParticipant> participants = game.getRoom().getParticipants();
        int totalQuestions = questions.size();
        int timeLimitPerQuestion = questions.isEmpty() ? 30 : questions.get(0).getTimeLimitSecs();

        long secondsElapsed = Duration.between(game.getStartedAt(), LocalDateTime.now()).getSeconds();
        long totalGameTimeAllowed = (long) totalQuestions * timeLimitPerQuestion;

        boolean timeExpired = secondsElapsed >= totalGameTimeAllowed;

        // Check if all players answered all questions
        List<GameAnswer> allAnswers = gameAnswerRepository.findByGameId(game.getId());
        boolean allPlayersAnsweredAll = (allAnswers.size() >= totalQuestions * participants.size());

        if (timeExpired || allPlayersAnsweredAll) {
            finishGame(game);
        }
    }

    private void finishGame(Game game) {
        game.setStatus(GameStatus.FINISHED);
        game.setEndedAt(LocalDateTime.now());
        game.getRoom().setStatus(RoomStatus.FINISHED);
        gameRepository.save(game);
        roomRepository.save(game.getRoom());

        // Update player stats
        List<RoomParticipant> participants = game.getRoom().getParticipants();
        Map<User, Integer> scoresMap = new HashMap<>();
        for (RoomParticipant p : participants) {
            int score = calculateUserTotalScore(game.getId(), p.getUser().getId());
            scoresMap.put(p.getUser(), score);
        }

        playerStatsService.recordGameResults(scoresMap, game.getRoom().getCategoryEntity());
        log.info("Game {} finished for room {}. Denormalized stats updated.", game.getId(), game.getRoom().getCode());
    }

    private int calculateCurrentQuestionIndex(Game game, List<GameQuestion> questions) {
        if (questions.isEmpty()) return 0;
        if (game.getStatus() == GameStatus.FINISHED) return questions.size();

        long secondsElapsed = Duration.between(game.getStartedAt(), LocalDateTime.now()).getSeconds();
        int timeLimitSecs = questions.get(0).getTimeLimitSecs();
        int index = (int) (secondsElapsed / timeLimitSecs);

        return Math.min(index, questions.size());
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
                        Collectors.summingInt(GameAnswer::getPointsEarned)
                ));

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
