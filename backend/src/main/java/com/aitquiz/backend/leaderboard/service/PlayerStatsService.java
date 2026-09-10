package com.aitquiz.backend.leaderboard.service;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.leaderboard.dto.PlayerCategoryStatsDto;
import com.aitquiz.backend.leaderboard.dto.PlayerStatsDto;
import com.aitquiz.backend.leaderboard.entity.PlayerCategoryStats;
import com.aitquiz.backend.leaderboard.entity.PlayerCategoryStatsId;
import com.aitquiz.backend.leaderboard.entity.PlayerStats;
import com.aitquiz.backend.leaderboard.repository.PlayerCategoryStatsRepository;
import com.aitquiz.backend.leaderboard.repository.PlayerStatsRepository;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
public class PlayerStatsService {


	private final PlayerStatsRepository playerStatsRepository;
	private final PlayerCategoryStatsRepository playerCategoryStatsRepository;
	private final UserRepository userRepository;
	private final com.aitquiz.backend.game.repository.GameAnswerRepository gameAnswerRepository;

	public PlayerStatsService(PlayerStatsRepository playerStatsRepository,
			PlayerCategoryStatsRepository playerCategoryStatsRepository,
			UserRepository userRepository,
			com.aitquiz.backend.game.repository.GameAnswerRepository gameAnswerRepository) {
		this.playerStatsRepository = playerStatsRepository;
		this.playerCategoryStatsRepository = playerCategoryStatsRepository;
		this.userRepository = userRepository;
		this.gameAnswerRepository = gameAnswerRepository;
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

		long globalRank = playerStatsRepository.countOrdinalRank(totalScore, totalRooms, user.getCreatedAt(), user.getId()) + 1;

		double winRate = 0.0;
		if (totalRooms > 0)
			winRate = Math.round(((double) totalWins / totalRooms * 100.0) * 100.0) / 100.0;

		List<com.aitquiz.backend.game.entity.GameAnswer> userAnswers = gameAnswerRepository
				.findByUserIdOrderByAnsweredAtAsc(userId);
		double accuracy = 0.0;
		int maxStreak = 0;
		int currentStreak = 0;
		double averageSpeed = 0.0;

		if (!userAnswers.isEmpty()) {
			long correctCount = userAnswers.stream().filter(ga -> Boolean.TRUE.equals(ga.getIsCorrect())).count();
			accuracy = Math.round(((double) correctCount / userAnswers.size() * 100.0) * 10.0) / 10.0;
			long totalMs = 0;
			for (com.aitquiz.backend.game.entity.GameAnswer ga : userAnswers) {
				if (Boolean.TRUE.equals(ga.getIsCorrect())) {
					currentStreak++;
					maxStreak = Math.max(maxStreak, currentStreak);
				} else {
					currentStreak = 0;
				}
				totalMs += (ga.getTimeTakenMs() != null) ? ga.getTimeTakenMs() : 0;
			}
			averageSpeed = (double) totalMs / userAnswers.size() / 1000.0;
			averageSpeed = Math.round(averageSpeed * 10.0) / 10.0;
		}

		Map<UUID, Integer> gameScores = new LinkedHashMap<>();
		Map<UUID, String> gameNames = new HashMap<>();
		Map<UUID, String> gameDates = new HashMap<>();
		java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("MMM dd");

		for (com.aitquiz.backend.game.entity.GameAnswer ga : userAnswers) {
			if (ga.getGameQuestion() != null && ga.getGameQuestion().getGame() != null) {
				com.aitquiz.backend.game.entity.Game game = ga.getGameQuestion().getGame();
				UUID gameId = game.getId();
				gameScores.put(gameId, gameScores.getOrDefault(gameId, 0) + (ga.getPointsEarned() != null ? ga.getPointsEarned() : 0));
				if (!gameNames.containsKey(gameId)) {
					String gName = (game.getRoom() != null && game.getRoom().getCategoryEntity() != null)
							? game.getRoom().getCategoryEntity().getName() : "Arena Match";
					gameNames.put(gameId, gName);
					String gDate = ga.getAnsweredAt() != null ? ga.getAnsweredAt().format(formatter) : "Recent";
					gameDates.put(gameId, gDate);
				}
			}
		}

		List<com.aitquiz.backend.leaderboard.dto.ScoreHistoryDto> scoreHistory = new ArrayList<>();
		int gCount = 1;
		for (Map.Entry<UUID, Integer> entry : gameScores.entrySet()) {
			scoreHistory.add(com.aitquiz.backend.leaderboard.dto.ScoreHistoryDto.builder()
					.gameName(gameNames.get(entry.getKey()))
					.score(entry.getValue())
					.gameNumber(gCount++)
					.date(gameDates.get(entry.getKey()))
					.build());
		}

		List<PlayerCategoryStats> catStatsList = playerCategoryStatsRepository.findByIdUserId(userId);
		List<PlayerCategoryStatsDto> categoryDtos = new ArrayList<>();

		if (catStatsList != null && !catStatsList.isEmpty()) {
			categoryDtos = catStatsList.stream()
					.map(cat -> {
						double catAccuracy = 0.0;
						String name = cat.getCategory() != null ? cat.getCategory().getName() : "General";
						if (cat.getCategory() != null) {
							List<com.aitquiz.backend.game.entity.GameAnswer> catAns = gameAnswerRepository
									.findByUserIdAndCategoryId(userId, cat.getCategory().getId());
							if (!catAns.isEmpty()) {
								long cCorrect = catAns.stream().filter(ga -> Boolean.TRUE.equals(ga.getIsCorrect()))
										.count();
								catAccuracy = Math.round(((double) cCorrect / catAns.size() * 100.0) * 10.0) / 10.0;
							}
						}
						double catWinRate = cat.getTotalGames() != null && cat.getTotalGames() > 0
								? Math.round(((double) cat.getTotalScore() / (cat.getTotalGames() * 100) * 100.0) * 10.0)
										/ 10.0
								: catAccuracy;
						return PlayerCategoryStatsDto.builder()
								.category(name)
								.categoryId(cat.getCategory() != null ? cat.getCategory().getId() : null)
								.categoryName(name)
								.categorySlug(cat.getCategory() != null ? cat.getCategory().getSlug() : null)
								.totalScore(cat.getTotalScore())
								.totalGames(cat.getTotalGames())
								.accuracy(catAccuracy)
								.winRate(catWinRate)
								.build();
					})
					.collect(Collectors.toList());
		}

		if (categoryDtos.isEmpty() && !userAnswers.isEmpty()) {
			Map<String, List<com.aitquiz.backend.game.entity.GameAnswer>> answersByCategory = userAnswers.stream()
					.collect(Collectors.groupingBy(ga -> {
						if (ga.getGameQuestion() != null && ga.getGameQuestion().getQuestion() != null
								&& ga.getGameQuestion().getQuestion().getCategory() != null) {
							return ga.getGameQuestion().getQuestion().getCategory().getName();
						}
						if (ga.getGameQuestion() != null && ga.getGameQuestion().getGame() != null
								&& ga.getGameQuestion().getGame().getRoom() != null) {
							Category roomCategory = ga.getGameQuestion().getGame().getRoom().getCategoryEntity();
							if (roomCategory != null) return roomCategory.getName();
						}
						return "General";
					}));

			categoryDtos = answersByCategory.entrySet().stream().map(entry -> {
				String catName = entry.getKey();
				List<com.aitquiz.backend.game.entity.GameAnswer> ansList = entry.getValue();
				long correctCount = ansList.stream().filter(ga -> Boolean.TRUE.equals(ga.getIsCorrect())).count();
				double catAccuracy = Math.round(((double) correctCount / ansList.size() * 100.0) * 10.0) / 10.0;
				long totalScoreCat = ansList.stream().mapToLong(ga -> ga.getPointsEarned() != null ? ga.getPointsEarned() : 0).sum();
				long distinctGames = ansList.stream()
						.map(ga -> ga.getGameQuestion() != null && ga.getGameQuestion().getGame() != null ? ga.getGameQuestion().getGame().getId() : null)
						.filter(Objects::nonNull)
						.distinct()
						.count();

				return PlayerCategoryStatsDto.builder()
						.category(catName)
						.categoryName(catName)
						.categorySlug(catName.toLowerCase().replace(" ", "-"))
						.totalScore(totalScoreCat)
						.totalGames((int) Math.max(1, distinctGames))
						.accuracy(catAccuracy)
						.winRate(catAccuracy)
						.build();
			}).collect(Collectors.toList());
		}

		return PlayerStatsDto.builder()
				.userId(user.getId())
				.nickname(user.getNickname())
				.avatarUrl(user.getAvatarUrl())
				.totalScore(totalScore)
				.totalWins(totalWins)
				.totalRooms(totalRooms)
				.globalRank(globalRank)
				.winRate(winRate)
				.averageSpeed(averageSpeed)
				.accuracy(accuracy)
				.bestStreak(maxStreak)

				.scoreHistory(scoreHistory)
				.categoryStats(categoryDtos)
				.build();
	}

	@Transactional(readOnly = true)
	public int getCurrentGlobalRank(UUID userId) {
		return calculateCurrentGlobalRank(userId, false);
	}

	@Transactional(readOnly = true)
	public Integer getCurrentGlobalRankIfRanked(UUID userId) {
		return calculateCurrentGlobalRank(userId, true);
	}

	private Integer calculateCurrentGlobalRank(UUID userId, boolean requireCompletedGame) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
		PlayerStats stats = playerStatsRepository.findById(userId).orElse(null);
		long totalScore = stats != null && stats.getTotalScore() != null ? stats.getTotalScore() : 0L;
		int totalRooms = stats != null && stats.getTotalRooms() != null ? stats.getTotalRooms() : 0;

		if (requireCompletedGame && totalRooms == 0)
			return null;

		return Math.toIntExact(
				playerStatsRepository.countOrdinalRank(totalScore, totalRooms, user.getCreatedAt(), userId) + 1);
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
		User managedUser = userRepository.findById(user.getId()).orElse(user);
		PlayerStats stats = playerStatsRepository.findById(managedUser.getId())
				.orElseGet(() -> PlayerStats.builder()
						.userId(managedUser.getId())
						.user(managedUser)
						.totalScore(0L)
						.totalWins(0)
						.totalRooms(0)
						.build());
		stats.setTotalScore(stats.getTotalScore() + score);
		stats.setTotalRooms(stats.getTotalRooms() + 1);
		if (isWinner)
			stats.setTotalWins(stats.getTotalWins() + 1);
		playerStatsRepository.saveAndFlush(stats);
		log.info("Updated stats for user {}: score +{}, rooms +1, win {}", managedUser.getId(), score, isWinner);
	}

	private void updatePlayerCategoryStats(User user, Category category, int score) {
		User managedUser = userRepository.findById(user.getId()).orElse(user);
		PlayerCategoryStatsId statsId = PlayerCategoryStatsId.builder()
				.userId(managedUser.getId())
				.categoryId(category.getId())
				.build();

		PlayerCategoryStats catStats = playerCategoryStatsRepository.findById(statsId)
				.orElseGet(() -> PlayerCategoryStats.builder()
						.id(statsId)
						.user(managedUser)
						.category(category)
						.totalScore(0L)
						.totalGames(0)
						.build());

		catStats.setTotalScore(catStats.getTotalScore() + score);
		catStats.setTotalGames(catStats.getTotalGames() + 1);

		playerCategoryStatsRepository.saveAndFlush(catStats);
		log.info("Updated category stats for user {} in category {}: score +{}, games +1",
				managedUser.getId(), category.getSlug(), score);
	}
}
