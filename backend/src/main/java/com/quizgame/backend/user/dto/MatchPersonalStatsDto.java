package com.quizgame.backend.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchPersonalStatsDto {
    private int score;
    private int correctAnswers;
    private int incorrectAnswers;
    private int accuracy;
    private double avgSpeedSeconds;
    private int bestStreak;
    private Map<String, Integer> categoryPerformance;
    private Integer previousRank;
    private int newRank;
    private Integer rankGained;
    private int pointsGained;
    private long currentTotalScore;
}
