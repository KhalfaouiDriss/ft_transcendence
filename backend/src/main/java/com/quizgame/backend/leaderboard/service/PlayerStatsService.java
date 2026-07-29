package com.quizgame.backend.leaderboard.service;

import com.quizgame.backend.category.entity.Category;
import com.quizgame.backend.common.exception.ResourceNotFoundException;
import com.quizgame.backend.leaderboard.dto.PlayerCategoryStatsDto;
import com.quizgame.backend.leaderboard.dto.PlayerStatsDto;
import com.quizgame.backend.leaderboard.entity.PlayerCategoryStats;
import com.quizgame.backend.leaderboard.entity.PlayerCategoryStatsId;
import com.quizgame.backend.leaderboard.entity.PlayerStats;
import com.quizgame.backend.leaderboard.repository.PlayerCategoryStatsRepository;
import com.quizgame.backend.leaderboard.repository.PlayerStatsRepository;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class PlayerStatsService {

	private static final Logger log = LoggerFactory.getLogger(PlayerStatsService.class);

	private final PlayerStatsRepository playerStatsRepository;
	private final PlayerCategoryStatsRepository playerCategoryStatsRepository;
	private final UserRepository userRepository;

	public PlayerStatsService(PlayerStatsRepository playerStatsRepository,
			PlayerCategoryStatsRepository playerCategoryStatsRepository,
			UserRepository userRepository) {
		this.playerStatsRepository = playerStatsRepository;
		this.playerCategoryStatsRepository = playerCategoryStatsRepository;
		this.userRepository = userRepository;
	}

	@Transactional(readOnly = true)
	public PlayerStatsDto getPlayerStats(UUID userId) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
		PlayerStats stats = playerStatsRepository.findById(userId)
				.orElse(null);

		long totalScore = stats != null ? stats.getTotalScore() : 0L;
		int totalWins = stats != null ? stats.getTotalWins() : 0;
		int totalRooms = stats != null ? stats.getTotalRooms() : 0;

		long globalRank = playerStatsRepository.countOrdinalRank(totalScore, totalRooms, user.getCreatedAt()) + 1;

		double winRate = 0.0;
		if (totalRooms > 0)
			winRate = Math.round(((double) totalWins / totalRooms * 100.0) * 100.0) / 100.0;

		List<PlayerCategoryStats> catStatsList = playerCategoryStatsRepository.findByIdUserId(userId);
		List<PlayerCategoryStatsDto> categoryDtos = catStatsList.stream()
				.map(cat -> PlayerCategoryStatsDto.builder()
						.categoryId(cat.getCategory() != null ? cat.getCategory().getId() : null)
						.categoryName(cat.getCategory() != null ? cat.getCategory().getName() : null)
						.categorySlug(cat.getCategory() != null ? cat.getCategory().getSlug() : null)
						.totalScore(cat.getTotalScore())
						.totalGames(cat.getTotalGames())
						.build())
				.toList();
		return PlayerStatsDto.builder()
				.userId(user.getId())
				.nickname(user.getNickname())
				.avatarUrl(user.getAvatarUrl())
				.totalScore(totalScore)
				.totalWins(totalWins)
				.totalRooms(totalRooms)
				.globalRank(globalRank)
				.winRate(winRate)
				.categoryStats(categoryDtos)
				.build();
	}

	@Transactional
	public void recordGameResults(Map<User, Integer> userScores, Category category) {
		if (userScores == null || userScores.isEmpty())
			return;

		int highestScore = userScores.values().stream().mapToInt(Integer::intValue).max().orElse(0);

		for (Map.Entry<User, Integer> entry : userScores.entrySet()) {
			User user = entry.getKey();
			int score = entry.getValue();
			boolean isWinner = score > 0 && score == highestScore;

			updatePlayerStats(user, score, isWinner);
			if (category != null)
				updatePlayerCategoryStats(user, category, score);
		}
	}

	private void updatePlayerStats(User user, int score, boolean isWinner) {
		PlayerStats stats = playerStatsRepository.findById(user.getId())
				.orElseGet(() -> PlayerStats.builder()
						.userId(user.getId())
						.user(user)
						.totalScore(0L)
						.totalWins(0)
						.totalRooms(0)
						.build());
		stats.setTotalScore(stats.getTotalScore() + score);
		stats.setTotalRooms(stats.getTotalRooms() + 1);
		if (isWinner)
			stats.setTotalWins(stats.getTotalWins() + 1);
		playerStatsRepository.save(stats);
		log.info("Updated stats for user {}: score +{}, rooms +1, win {}", user.getId(), score, isWinner);
	}

	private void updatePlayerCategoryStats(User user, Category category, int score) {
		PlayerCategoryStatsId statsId = PlayerCategoryStatsId.builder()
				.userId(user.getId())
				.categoryId(category.getId())
				.build();

		PlayerCategoryStats catStats = playerCategoryStatsRepository.findById(statsId)
				.orElseGet(() -> PlayerCategoryStats.builder()
						.id(statsId)
						.user(user)
						.category(category)
						.totalScore(0L)
						.totalGames(0)
						.build());

		catStats.setTotalScore(catStats.getTotalScore() + score);
		catStats.setTotalGames(catStats.getTotalGames() + 1);

		playerCategoryStatsRepository.save(catStats);
		log.info("Updated category stats for user {} in category {}: score +{}, games +1",
				user.getId(), category.getSlug(), score);
	}
}
