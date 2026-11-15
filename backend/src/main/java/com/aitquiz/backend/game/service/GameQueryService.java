package com.aitquiz.backend.game.service;

import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.game.dto.GamePlayerScoreDto;
import com.aitquiz.backend.game.dto.GameStateDto;
import com.aitquiz.backend.game.entity.Game;
import com.aitquiz.backend.game.entity.GameAnswer;
import com.aitquiz.backend.game.entity.GameQuestion;
import com.aitquiz.backend.game.entity.GameStatus;
import com.aitquiz.backend.game.repository.GameAnswerRepository;
import com.aitquiz.backend.game.repository.GameQuestionRepository;
import com.aitquiz.backend.game.repository.GameRepository;
import com.aitquiz.backend.question.dto.QuestionDto;
import com.aitquiz.backend.question.entity.Answer;
import com.aitquiz.backend.question.service.QuestionDtoMapper;
import com.aitquiz.backend.room.entity.Room;
import com.aitquiz.backend.room.entity.RoomParticipant;
import com.aitquiz.backend.websocket.dto.QuestionBroadcastDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Slf4j
public class GameQueryService {

    private final GameRepository gameRepository;
    private final GameQuestionRepository gameQuestionRepository;
    private final GameAnswerRepository gameAnswerRepository;
    private final GameOrchestrator gameOrchestrator;
    private final QuestionDtoMapper questionDtoMapper;

    public GameQueryService(GameRepository gameRepository,
                            GameQuestionRepository gameQuestionRepository,
                            GameAnswerRepository gameAnswerRepository,
                            @Lazy GameOrchestrator gameOrchestrator,
                            QuestionDtoMapper questionDtoMapper) {
        this.gameRepository = gameRepository;
        this.gameQuestionRepository = gameQuestionRepository;
        this.gameAnswerRepository = gameAnswerRepository;
        this.gameOrchestrator = gameOrchestrator;
        this.questionDtoMapper = questionDtoMapper;
    }

    @Transactional(readOnly = true)
    public GameStateDto getGameState(String roomCode, UUID userId) {
        Game game = gameRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Game not found for room code: " + roomCode));

        Room room = game.getRoom();
        ensureParticipant(room, userId);

        List<GameQuestion> questions = gameQuestionRepository.findByGameIdOrderByOrderIndexAsc(game.getId());
        int totalQuestions = questions.size();
        QuestionBroadcastDto liveState = game.getStatus() == GameStatus.IN_PROGRESS
                ? requireLiveState(roomCode)
                : null;
        int currentQuestionIndex = liveState != null
                ? validateQuestionIndex(liveState.getQuestionIndex(), totalQuestions)
                : totalQuestions;

        GameQuestion currentQuestion = currentQuestionIndex < totalQuestions
                ? questions.get(currentQuestionIndex)
                : null;
        QuestionDto questionDto = null;
        boolean hasAnsweredCurrent = false;
        UUID userSelectedAnswerId = null;
        boolean currentQuestionRevealed = false;
        UUID correctAnswerId = null;
        Integer timeRemaining = null;

        if (currentQuestion != null && game.getStatus() == GameStatus.IN_PROGRESS) {
            questionDto = liveState.getQuestion() != null
                    ? liveState.getQuestion()
                    : questionDtoMapper.toDto(currentQuestion.getQuestion());
            Optional<GameAnswer> existingAnswer = gameAnswerRepository
                    .findByGameQuestionIdAndUserId(currentQuestion.getId(), userId);
            if (existingAnswer.isPresent()) {
                hasAnsweredCurrent = true;
                if (existingAnswer.get().getAnswer() != null)
                    userSelectedAnswerId = existingAnswer.get().getAnswer().getId();
            }

            currentQuestionRevealed = gameOrchestrator.isCurrentQuestionRevealed(roomCode);
            if (currentQuestionRevealed) {
                correctAnswerId = currentQuestion.getQuestion().getAnswers().stream()
                        .filter(answer -> Boolean.TRUE.equals(answer.getIsCorrect()))
                        .map(Answer::getId)
                        .findFirst()
                        .orElse(null);
            }
            timeRemaining = liveState.getTimeRemainingSeconds();
        }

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
                .playerScores(calculatePlayerScores(game, room.getParticipants()))
                .startedAt(game.getStartedAt())
                .endedAt(game.getEndedAt())
                .build();
    }

    private void ensureParticipant(Room room, UUID userId) {
        if (userId != null && room.getParticipants().stream()
                .noneMatch(participant -> participant.getUser() != null
                        && participant.getUser().getId().equals(userId)))
            throw new IllegalStateException("User is not a participant in this room");
    }

    private QuestionBroadcastDto requireLiveState(String roomCode) {
        QuestionBroadcastDto liveState = gameOrchestrator.getCurrentState(roomCode);
        if (liveState == null)
            throw new IllegalStateException("Live game session is unavailable for room: " + roomCode);
        return liveState;
    }

    private int validateQuestionIndex(int questionIndex, int totalQuestions) {
        if (questionIndex < 0 || questionIndex >= totalQuestions)
            throw new IllegalStateException("Live game session contains an invalid question index: " + questionIndex);
        return questionIndex;
    }

    private List<GamePlayerScoreDto> calculatePlayerScores(Game game, List<RoomParticipant> participants) {
        List<GameAnswer> allAnswers = gameAnswerRepository.findByGameId(game.getId());
        Map<UUID, Integer> scoreByUser = allAnswers.stream()
                .collect(Collectors.groupingBy(
                        answer -> answer.getUser().getId(),
                        Collectors.summingInt(GameAnswer::getPointsEarned)));

        return participants.stream()
                .map(participant -> GamePlayerScoreDto.builder()
                        .userId(participant.getUser().getId())
                        .nickname(participant.getUser().getNickname())
                        .avatarUrl(participant.getUser().getAvatarUrl())
                        .score(scoreByUser.getOrDefault(participant.getUser().getId(), 0))
                .build())
                .sorted(Comparator.comparingInt(GamePlayerScoreDto::getScore).reversed())
                .toList();
    }
}
