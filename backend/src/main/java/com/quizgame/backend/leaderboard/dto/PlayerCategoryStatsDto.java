package com.quizgame.backend.leaderboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerCategoryStatsDto {
    private String category;
    private Long categoryId;
    private String categoryName;
    private String categorySlug;
    private Long totalScore;
    private Integer totalGames;
    private Double accuracy;
    private Double winRate;
}
