package com.aitquiz.backend.game.service;

import com.aitquiz.backend.common.config.AppProperties;
import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.game.dto.AnswerSubmissionRequest;
import com.aitquiz.backend.game.dto.AnswerSubmissionResponse;
import com.aitquiz.backend.game.entity.Game;
import com.aitquiz.backend.game.entity.GameAnswer;
import com.aitquiz.backend.game.entity.GameQuestion;
import com.aitquiz.backend.game.entity.GameStatus;
import com.aitquiz.backend.question.entity.Answer;
import com.aitquiz.backend.game.repository.GameAnswerRepository;
import com.aitquiz.backend.game.repository.GameQuestionRepository;
import com.aitquiz.backend.game.repository.GameRepository;
import com.aitquiz.backend.question.repository.AnswerRepository;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@Slf4j
public class GameAnswerService {

    private final GameRepository gameRepository;
    private final GameQuestionRepository gameQuestionRepository;
    private final GameAnswerRepository gameAnswerRepository;
    private final AnswerRepository answerRepository;
    private final UserRepository userRepository;
    private final AppProperties appProperties;

    public GameAnswerService(GameRepository gameRepository,
                             GameQuestionRepository gameQuestionRepository,
                             GameAnswerRepository gameAnswerRepository,
                             AnswerRepository answerRepository,
                             UserRepository userRepository,
                             AppProperties appProperties) {
        this.gameRepository = gameRepository;
        this.gameQuestionRepository = gameQuestionRepository;
        this.gameAnswerRepository = gameAnswerRepository;
        this.answerRepository = answerRepository;
        this.userRepository = userRepository;
        this.appProperties = appProperties;
    }

    @Transactional
    public AnswerSubmissionResponse submitAnswer(String roomCode,
                                                 UUID userId,
                                                 AnswerSubmissionRequest request,
                                                 int currentQuestionIndex,
                                                 Integer timeTakenMs) {
        Game game = gameRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Game not found for room code: " + roomCode));

        if (game.getStatus() != GameStatus.IN_PROGRESS)
            throw new IllegalStateException("Game is not in progress");

        boolean isParticipant = game.getRoom().getParticipants().stream()
                .anyMatch(participant -> participant.getUser().getId().equals(userId));
        if (!isParticipant)
            throw new IllegalStateException("User is not a participant in this room");

        List<GameQuestion> questions = gameQuestionRepository.findByGameIdOrderByOrderIndexAsc(game.getId());
        if (currentQuestionIndex < 0 || currentQuestionIndex >= questions.size())
            throw new IllegalStateException("Current question index is outside this game");

        GameQuestion currentQuestion = questions.get(currentQuestionIndex);
        Optional<GameAnswer> existingAnswer = gameAnswerRepository
                .findByGameQuestionIdAndUserId(currentQuestion.getId(), userId);
        if (existingAnswer.isPresent())
            throw new IllegalStateException("You have already submitted an answer for this question");

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Answer selectedAnswer = null;
        boolean isCorrect = false;
        int pointsEarned = 0;
        if (request.getAnswerId() != null) {
            selectedAnswer = answerRepository.findById(request.getAnswerId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Answer not found with ID: " + request.getAnswerId()));

            if (!selectedAnswer.getQuestion().getId().equals(currentQuestion.getQuestion().getId()))
                throw new IllegalArgumentException("Selected answer does not belong to the current question");

            isCorrect = Boolean.TRUE.equals(selectedAnswer.getIsCorrect());
            pointsEarned = isCorrect ? pointsPerCorrectAnswer() : 0;
        }

        GameAnswer gameAnswer = GameAnswer.builder()
                .gameQuestion(currentQuestion)
                .user(user)
                .answer(selectedAnswer)
                .isCorrect(isCorrect)
                .pointsEarned(pointsEarned)
                .timeTakenMs(timeTakenMs != null ? timeTakenMs : 0)
                .build();
        gameAnswerRepository.save(gameAnswer);

        log.info("User {} answered question {} in game {}: correct={}, points={}",
                userId, currentQuestion.getQuestion().getId(), game.getId(), isCorrect, pointsEarned);

        Answer correctAnswer = currentQuestion.getQuestion().getAnswers().stream()
                .filter(answer -> Boolean.TRUE.equals(answer.getIsCorrect()))
                .findFirst()
                .orElse(null);

        return AnswerSubmissionResponse.builder()
                .isCorrect(isCorrect)
                .pointsEarned(pointsEarned)
                .correctAnswerId(correctAnswer != null ? correctAnswer.getId() : null)
                .correctAnswerContent(correctAnswer != null ? correctAnswer.getContent() : null)
                .userTotalScore(calculateUserTotalScore(game.getId(), userId))
                .isGameFinished(game.getStatus() == GameStatus.FINISHED)
                .build();
    }

    private int pointsPerCorrectAnswer() {
        int configuredPoints = appProperties.getGame().getPointsPerCorrectAnswer();
        return configuredPoints > 0 ? configuredPoints : 100;
    }

    private int calculateUserTotalScore(UUID gameId, UUID userId) {
        return gameAnswerRepository.findByGameIdAndUserId(gameId, userId).stream()
                .mapToInt(GameAnswer::getPointsEarned)
                .sum();
    }
}
