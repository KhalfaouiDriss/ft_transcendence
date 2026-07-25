package com.quizgame.backend.game.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnswerSubmissionResponse {
    private boolean isCorrect;
    private int pointsEarned;
    private UUID correctAnswerId;
    private String correctAnswerContent;
    private int userTotalScore;
    private boolean isGameFinished;
}
