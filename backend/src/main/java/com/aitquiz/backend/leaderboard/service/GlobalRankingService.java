package com.aitquiz.backend.leaderboard.service;

import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.leaderboard.entity.PlayerStats;
import com.aitquiz.backend.leaderboard.repository.PlayerStatsRepository;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class GlobalRankingService {

	private final UserRepository userRepository;
	private final PlayerStatsRepository playerStatsRepository;

	public GlobalRankingService(UserRepository userRepository,
			PlayerStatsRepository playerStatsRepository) {
		this.userRepository = userRepository;
		this.playerStatsRepository = playerStatsRepository;
	}

	@Transactional(readOnly = true)
	public int getCurrentRank(UUID userId) {
		return getCurrentRank(userId, false);
	}

	@Transactional(readOnly = true)
	public Integer getCurrentRankIfPlayed(UUID userId) {
		return getCurrentRank(userId, true);
	}

	private Integer getCurrentRank(UUID userId, boolean requireCompletedGame) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
		PlayerStats stats = playerStatsRepository.findById(userId).orElse(null);
		long score = stats != null && stats.getTotalScore() != null ? stats.getTotalScore() : 0L;
		int games = stats != null && stats.getTotalRooms() != null ? stats.getTotalRooms() : 0;
		if (requireCompletedGame && games == 0)
			return null;
		return calculateRank(userId, score, games, user.getCreatedAt());
	}

	@Transactional(readOnly = true)
	public int calculateRank(UUID userId, long score, int games, LocalDateTime createdAt) {
		Map<UUID, PlayerStats> statsByUser = playerStatsRepository.findAll().stream()
				.collect(Collectors.toMap(PlayerStats::getUserId, Function.identity()));

		long playersAhead = userRepository.findAll().stream()
				.filter(other -> !other.getId().equals(userId))
				.filter(other -> {
					PlayerStats otherStats = statsByUser.get(other.getId());
					long otherScore = otherStats != null && otherStats.getTotalScore() != null
							? otherStats.getTotalScore() : 0L;
					int otherGames = otherStats != null && otherStats.getTotalRooms() != null
							? otherStats.getTotalRooms() : 0;
					return ranksAhead(other.getId(), otherScore, otherGames, other.getCreatedAt(),
							userId, score, games, createdAt);
				})
				.count();
		return Math.toIntExact(playersAhead + 1);
	}

	private static boolean ranksAhead(UUID firstId, long firstScore, int firstGames, LocalDateTime firstCreatedAt,
			UUID secondId, long secondScore, int secondGames, LocalDateTime secondCreatedAt) {
		if (firstScore != secondScore)
			return firstScore > secondScore;
		if (firstGames != secondGames)
			return firstGames < secondGames;

		LocalDateTime safeFirstCreatedAt = firstCreatedAt != null ? firstCreatedAt : LocalDateTime.MAX;
		LocalDateTime safeSecondCreatedAt = secondCreatedAt != null ? secondCreatedAt : LocalDateTime.MAX;
		int createdAtComparison = safeFirstCreatedAt.compareTo(safeSecondCreatedAt);
		if (createdAtComparison != 0)
			return createdAtComparison < 0;
		return firstId.toString().compareTo(secondId.toString()) < 0;
	}
}
