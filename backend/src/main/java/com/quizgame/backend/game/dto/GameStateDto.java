package com.quizgame.backend.game.dto;

import com.quizgame.backend.question.dto.QuestionDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameStateDto {
    private UUID gameId;
    private String roomCode;
    private String status;
    private int currentQuestionIndex;
    private int totalQuestions;
    private QuestionDto currentQuestion;
    private Integer timeRemainingSeconds;
    private boolean hasUserAnsweredCurrentQuestion;
    private UUID userSelectedAnswerId;
    private boolean currentQuestionRevealed;
    private UUID correctAnswerId;
    private List<GamePlayerScoreDto> playerScores;
    private LocalDateTime startedAt;
    private LocalDateTime endedAt;
}
