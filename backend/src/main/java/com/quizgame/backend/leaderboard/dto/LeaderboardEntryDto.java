package com.quizgame.backend.leaderboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaderboardEntryDto {
	private Long rank;
	private UUID id;
	private String nickname;
	private String avatarUrl;

	private Long score;
	private Integer totalWins;
	private Integer gamesPlayed;
	private Double accuracy;
	private LocalDateTime createdAt;

	@Builder.Default
	private String movementType = "same";

	@Builder.Default
	private Integer movementValue = 0;
}
