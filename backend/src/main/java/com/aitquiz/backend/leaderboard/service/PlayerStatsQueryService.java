package com.aitquiz.backend.leaderboard.service;

import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.game.entity.Game;
import com.aitquiz.backend.game.entity.GameAnswer;
import com.aitquiz.backend.game.repository.GameAnswerRepository;
import com.aitquiz.backend.leaderboard.dto.PlayerCategoryStatsDto;
import com.aitquiz.backend.leaderboard.dto.PlayerStatsDto;
import com.aitquiz.backend.leaderboard.dto.ScoreHistoryDto;
import com.aitquiz.backend.leaderboard.entity.PlayerCategoryStats;
import com.aitquiz.backend.leaderboard.entity.PlayerStats;
import com.aitquiz.backend.leaderboard.repository.PlayerCategoryStatsRepository;
import com.aitquiz.backend.leaderboard.repository.PlayerStatsRepository;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class PlayerStatsQueryService {

	private final PlayerStatsRepository playerStatsRepository;
	private final PlayerCategoryStatsRepository playerCategoryStatsRepository;
	private final UserRepository userRepository;
	private final GameAnswerRepository gameAnswerRepository;
	private final GlobalRankingService globalRankingService;

	public PlayerStatsQueryService(PlayerStatsRepository playerStatsRepository,
			PlayerCategoryStatsRepository playerCategoryStatsRepository,
			UserRepository userRepository,
			GameAnswerRepository gameAnswerRepository,
			GlobalRankingService globalRankingService) {
		this.playerStatsRepository = playerStatsRepository;
		this.playerCategoryStatsRepository = playerCategoryStatsRepository;
		this.userRepository = userRepository;
		this.gameAnswerRepository = gameAnswerRepository;
		this.globalRankingService = globalRankingService;
	}

	@Transactional(readOnly = true)
	public PlayerStatsDto getPlayerStats(UUID userId) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
		PlayerStats stats = playerStatsRepository.findById(userId).orElse(null);

		long totalScore = stats != null ? stats.getTotalScore() : 0L;
		int totalWins = stats != null ? stats.getTotalWins() : 0;
		int totalRooms = stats != null ? stats.getTotalRooms() : 0;
		long globalRank = globalRankingService.calculateRank(
				user.getId(), totalScore, totalRooms, user.getCreatedAt());
		double winRate = totalRooms > 0
				? Math.round(((double) totalWins / totalRooms * 100.0) * 100.0) / 100.0
				: 0.0;

		List<GameAnswer> userAnswers = gameAnswerRepository.findByUserIdOrderByAnsweredAtAsc(userId);
		AnswerMetrics metrics = calculateAnswerMetrics(userAnswers);
		double accuracy = percentage(stats != null ? stats.getCorrectAnswers() : 0L,
				stats != null ? stats.getTotalAnswers() : 0L);

		return PlayerStatsDto.builder()
				.userId(user.getId())
				.nickname(user.getNickname())
				.avatarUrl(user.getAvatarUrl())
				.totalScore(totalScore)
				.totalWins(totalWins)
				.totalRooms(totalRooms)
				.globalRank(globalRank)
				.winRate(winRate)
				.averageSpeed(metrics.averageSpeed())
				.accuracy(accuracy)
				.bestStreak(metrics.bestStreak())
				.scoreHistory(buildScoreHistory(userAnswers))
				.categoryStats(buildCategoryStats(userId))
				.build();
	}

	private AnswerMetrics calculateAnswerMetrics(List<GameAnswer> answers) {
		if (answers.isEmpty())
			return new AnswerMetrics(0.0, 0);

		long totalMs = 0;
		int bestStreak = 0;
		int currentStreak = 0;
		for (GameAnswer answer : answers) {
			if (Boolean.TRUE.equals(answer.getIsCorrect())) {
				currentStreak++;
				bestStreak = Math.max(bestStreak, currentStreak);
			} else {
				currentStreak = 0;
			}
			totalMs += answer.getTimeTakenMs() != null ? answer.getTimeTakenMs() : 0;
		}
		double averageSpeed = roundToOneDecimal((double) totalMs / answers.size() / 1000.0);
		return new AnswerMetrics(averageSpeed, bestStreak);
	}

	private List<ScoreHistoryDto> buildScoreHistory(List<GameAnswer> answers) {
		Map<UUID, Integer> gameScores = new LinkedHashMap<>();
		Map<UUID, String> gameNames = new HashMap<>();
		Map<UUID, String> gameDates = new HashMap<>();
		DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd");

		for (GameAnswer answer : answers) {
			if (answer.getGameQuestion() == null || answer.getGameQuestion().getGame() == null)
				continue;
			Game game = answer.getGameQuestion().getGame();
			UUID gameId = game.getId();
			gameScores.merge(gameId, answer.getPointsEarned() != null ? answer.getPointsEarned() : 0, Integer::sum);
			if (!gameNames.containsKey(gameId)) {
				String name = game.getRoom() != null && game.getRoom().getCategoryEntity() != null
						? game.getRoom().getCategoryEntity().getName() : "Arena Match";
				gameNames.put(gameId, name);
				gameDates.put(gameId, answer.getAnsweredAt() != null
						? answer.getAnsweredAt().format(formatter) : "Recent");
			}
		}

		List<ScoreHistoryDto> history = new ArrayList<>();
		int gameNumber = 1;
		for (Map.Entry<UUID, Integer> entry : gameScores.entrySet()) {
			history.add(ScoreHistoryDto.builder()
					.gameName(gameNames.get(entry.getKey()))
					.score(entry.getValue())
					.gameNumber(gameNumber++)
					.date(gameDates.get(entry.getKey()))
					.build());
		}
		return history;
	}

	private List<PlayerCategoryStatsDto> buildCategoryStats(UUID userId) {
		List<PlayerCategoryStats> storedStats = playerCategoryStatsRepository.findByIdUserId(userId);
		if (storedStats == null || storedStats.isEmpty())
			return List.of();
		return storedStats.stream().map(this::toCategoryDto).toList();
	}

	private PlayerCategoryStatsDto toCategoryDto(PlayerCategoryStats stats) {
		String name = stats.getCategory() != null ? stats.getCategory().getName() : "General";
		double accuracy = percentage(stats.getCorrectAnswers(), stats.getTotalAnswers());
		double winRate = percentage(stats.getTotalWins(), stats.getTotalGames());
		return PlayerCategoryStatsDto.builder()
				.category(name)
				.categoryId(stats.getCategory() != null ? stats.getCategory().getId() : null)
				.categoryName(name)
				.categorySlug(stats.getCategory() != null ? stats.getCategory().getSlug() : null)
				.totalScore(stats.getTotalScore())
				.totalGames(stats.getTotalGames())
				.accuracy(accuracy)
				.winRate(winRate)
				.build();
	}

	private double percentage(Number numerator, Number denominator) {
		long denominatorValue = denominator != null ? denominator.longValue() : 0L;
		if (denominatorValue == 0L)
			return 0.0;
		long numeratorValue = numerator != null ? numerator.longValue() : 0L;
		return roundToOneDecimal((double) numeratorValue / denominatorValue * 100.0);
	}

	private double roundToOneDecimal(double value) {
		return Math.round(value * 10.0) / 10.0;
	}

	private record AnswerMetrics(double averageSpeed, int bestStreak) {
	}
}
