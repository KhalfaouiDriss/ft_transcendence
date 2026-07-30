package com.quizgame.backend.leaderboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerStatsDto {
    private UUID userId;
    private String nickname;
    private String avatarUrl;
    private Long totalScore;
    private Integer totalWins;
    private Integer totalRooms;
    private Long globalRank;
    private Double winRate;
    private Double averageSpeed;
    private Double accuracy;
    private Integer bestStreak;
    private List<RankHistoryDto> rankHistory;
    private List<ScoreHistoryDto> scoreHistory;
    private List<PlayerCategoryStatsDto> categoryStats;
}
