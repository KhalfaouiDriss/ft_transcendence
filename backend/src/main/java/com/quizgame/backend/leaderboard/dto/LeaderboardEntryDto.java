package com.quizgame.backend.leaderboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaderboardEntryDto {
    private Long rank;
    private UUID userId;
    private String nickname;
    private String avatarUrl;
    private Long totalScore;
    private Integer totalWins;
    private Integer totalRooms;
    private Double winRate;
}
