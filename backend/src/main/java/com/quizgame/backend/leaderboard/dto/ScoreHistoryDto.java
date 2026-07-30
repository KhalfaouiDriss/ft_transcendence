package com.quizgame.backend.leaderboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScoreHistoryDto {
    private String gameName;
    private Integer score;
    private Integer gameNumber;
    private String date;
}
