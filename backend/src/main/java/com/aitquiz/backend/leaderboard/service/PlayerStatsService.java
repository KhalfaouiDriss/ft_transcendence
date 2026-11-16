package com.aitquiz.backend.leaderboard.service;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.leaderboard.dto.PlayerStatsDto;
import com.aitquiz.backend.leaderboard.entity.PlayerCategoryStats;
import com.aitquiz.backend.leaderboard.entity.PlayerCategoryStatsId;
import com.aitquiz.backend.leaderboard.entity.PlayerStats;
import com.aitquiz.backend.leaderboard.repository.PlayerCategoryStatsRepository;
import com.aitquiz.backend.leaderboard.repository.PlayerStatsRepository;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.UUID;

@Service
public class PlayerStatsService {

	private final PlayerStatsRepository playerStatsRepository;
	private final PlayerCategoryStatsRepository playerCategoryStatsRepository;
	private final UserRepository userRepository;
	private final PlayerStatsQueryService queryService;
	private final GlobalRankingService globalRankingService;

	public PlayerStatsService(PlayerStatsRepository playerStatsRepository,
			PlayerCategoryStatsRepository playerCategoryStatsRepository,
			UserRepository userRepository,
			PlayerStatsQueryService queryService,
			GlobalRankingService globalRankingService) {
		this.playerStatsRepository = playerStatsRepository;
		this.playerCategoryStatsRepository = playerCategoryStatsRepository;
		this.userRepository = userRepository;
		this.queryService = queryService;
		this.globalRankingService = globalRankingService;
	}

	public PlayerStatsDto getPlayerStats(UUID userId) {
		return queryService.getPlayerStats(userId);
	}

	@Transactional(readOnly = true)
	public int getCurrentGlobalRank(UUID userId) {
		return globalRankingService.getCurrentRank(userId);
	}

	@Transactional(readOnly = true)
	public Integer getCurrentGlobalRankIfRanked(UUID userId) {
		return globalRankingService.getCurrentRankIfPlayed(userId);
	}

	@Transactional
	public void recordGameResults(Collection<PlayerGameResult> results, Category category) {
		if (results == null || results.isEmpty())
			return;
		int highestScore = results.stream().mapToInt(PlayerGameResult::score).max().orElse(0);

		for (PlayerGameResult result : results) {
			int score = result.score();
			boolean isWinner = score > 0 && score == highestScore;
			int wins = isWinner ? 1 : 0;

			PlayerStats stats = playerStatsRepository.findById(result.userId())
					.orElseGet(() -> PlayerStats.builder().userId(result.userId()).build());
			stats.setTotalScore(value(stats.getTotalScore()) + score);
			stats.setTotalWins(value(stats.getTotalWins()) + wins);
			stats.setTotalRooms(value(stats.getTotalRooms()) + 1);
			stats.setTotalAnswers(value(stats.getTotalAnswers()) + result.totalAnswers());
			stats.setCorrectAnswers(value(stats.getCorrectAnswers()) + result.correctAnswers());
			playerStatsRepository.save(stats);

			if (category != null) {
				User user = userRepository.findById(result.userId())
						.orElseThrow(() -> new ResourceNotFoundException("User not found"));
				PlayerCategoryStatsId id = new PlayerCategoryStatsId(result.userId(), category.getId());
				PlayerCategoryStats categoryStats = playerCategoryStatsRepository.findById(id)
						.orElseGet(() -> PlayerCategoryStats.builder()
								.id(id)
								.user(user)
								.category(category)
								.build());
				categoryStats.setTotalScore(value(categoryStats.getTotalScore()) + score);
				categoryStats.setTotalGames(value(categoryStats.getTotalGames()) + 1);
				categoryStats.setTotalWins(value(categoryStats.getTotalWins()) + wins);
				categoryStats.setTotalAnswers(value(categoryStats.getTotalAnswers()) + result.totalAnswers());
				categoryStats.setCorrectAnswers(value(categoryStats.getCorrectAnswers()) + result.correctAnswers());
				playerCategoryStatsRepository.save(categoryStats);
			}
		}
	}

	private static int value(Integer number) {
		return number != null ? number : 0;
	}

	private static long value(Long number) {
		return number != null ? number : 0L;
	}

	public record PlayerGameResult(UUID userId, int score, int totalAnswers, int correctAnswers) {
		public PlayerGameResult {
			if (userId == null)
				throw new IllegalArgumentException("User ID is required");
			if (score < 0 || totalAnswers < 0 || correctAnswers < 0 || correctAnswers > totalAnswers)
				throw new IllegalArgumentException("Game result counters must be non-negative and internally consistent");
		}
	}
}
