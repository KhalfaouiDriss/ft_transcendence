package com.quizgame.backend.leaderboard.service;

import com.quizgame.backend.category.repository.CategoryRepository;
import com.quizgame.backend.game.entity.GameAnswer;
import com.quizgame.backend.game.repository.GameAnswerRepository;
import com.quizgame.backend.leaderboard.dto.LeaderboardEntryDto;
import com.quizgame.backend.leaderboard.entity.PlayerCategoryStats;
import com.quizgame.backend.leaderboard.entity.PlayerStats;
import com.quizgame.backend.leaderboard.repository.PlayerCategoryStatsRepository;
import com.quizgame.backend.leaderboard.repository.PlayerStatsRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class LeaderboardService {

	private final PlayerStatsRepository playerStatsRepository;
	private final PlayerCategoryStatsRepository playerCategoryStatsRepository;
	private final CategoryRepository categoryRepository;
	private final GameAnswerRepository gameAnswerRepository;

	public LeaderboardService(PlayerStatsRepository playerStatsRepository) {
		this(playerStatsRepository, null, null, null);
	}

	@Autowired
	public LeaderboardService(PlayerStatsRepository playerStatsRepository,
			PlayerCategoryStatsRepository playerCategoryStatsRepository,
			CategoryRepository categoryRepository,
			GameAnswerRepository gameAnswerRepository) {
		this.playerStatsRepository = playerStatsRepository;
		this.playerCategoryStatsRepository = playerCategoryStatsRepository;
		this.categoryRepository = categoryRepository;
		this.gameAnswerRepository = gameAnswerRepository;
	}

	@Transactional(readOnly = true)
	public Page<LeaderboardEntryDto> getLeaderboard(Pageable pageable) {
		return getLeaderboard(null, null, null, pageable.getPageNumber(), pageable.getPageSize());
	}

	@Transactional(readOnly = true)
	public Page<LeaderboardEntryDto> getLeaderboard(String search, String category, String sortBy, int page, int size) {
		Pageable pageable = PageRequest.of(page, size);
		boolean isCategoryFiltered = category != null && !category.isBlank()
				&& !"all".equalsIgnoreCase(category.trim());

		if (isCategoryFiltered && playerCategoryStatsRepository != null) {
			return getCategoryLeaderboard(search, category.trim(), sortBy, pageable);
		} else {
			return getGlobalLeaderboard(search, sortBy, pageable);
		}
	}

	private Page<LeaderboardEntryDto> getGlobalLeaderboard(String search, String sortBy, Pageable pageable) {
		Page<com.quizgame.backend.user.entity.User> usersPage;
		String sort = sortBy != null ? sortBy.toLowerCase().trim() : "score";

		if ("games".equals(sort)) {
			usersPage = playerStatsRepository.findGlobalLeaderboardUsersByGames(search, pageable);
		} else if ("accuracy".equals(sort)) {
			usersPage = playerStatsRepository.findGlobalLeaderboardUsersByAccuracy(search, pageable);
		} else {
			usersPage = playerStatsRepository.findGlobalLeaderboardUsersByScore(search, pageable);
		}

		List<LeaderboardEntryDto> entries = new ArrayList<>();
		long startRank = (long) pageable.getPageNumber() * pageable.getPageSize() + 1;
		List<com.quizgame.backend.user.entity.User> content = usersPage.getContent();

		for (int i = 0; i < content.size(); i++) {
			com.quizgame.backend.user.entity.User user = content.get(i);
			long rank = startRank + i;
			PlayerStats stats = playerStatsRepository.findById(user.getId())
					.orElse(user.getPlayerStats());

			List<GameAnswer> userAnswers = (gameAnswerRepository != null)
					? gameAnswerRepository.findByUserIdOrderByAnsweredAtAsc(user.getId())
					: List.of();

			long score = (stats != null && stats.getTotalScore() != null && stats.getTotalScore() > 0)
					? stats.getTotalScore()
					: userAnswers.stream().mapToLong(ga -> ga.getPointsEarned() != null ? ga.getPointsEarned() : 0).sum();

			int totalWins = (stats != null && stats.getTotalWins() != null) ? stats.getTotalWins() : 0;
			int gamesPlayed = (stats != null && stats.getTotalRooms() != null && stats.getTotalRooms() > 0)
					? stats.getTotalRooms()
					: (int) userAnswers.stream()
							.filter(ga -> ga.getGameQuestion() != null && ga.getGameQuestion().getGame() != null)
							.map(ga -> ga.getGameQuestion().getGame().getId())
							.distinct()
							.count();

			double accuracy = 0.0;
			if (!userAnswers.isEmpty()) {
				long correctCount = userAnswers.stream().filter(ga -> Boolean.TRUE.equals(ga.getIsCorrect())).count();
				accuracy = Math.round(((double) correctCount / userAnswers.size() * 100.0) * 10.0) / 10.0;
			} else if (gamesPlayed > 0 && totalWins > 0) {
				accuracy = Math.round(((double) totalWins / gamesPlayed * 100.0) * 10.0) / 10.0;
			}

			LeaderboardEntryDto entry = LeaderboardEntryDto.builder()
					.rank(0L)
					.id(user.getId())
					.nickname(user.getNickname())
					.avatarUrl(user.getAvatarUrl())
					.score(score)
					.totalWins(totalWins)
					.gamesPlayed(gamesPlayed)
					.accuracy(accuracy)
					.movementType("same")
					.movementValue(0)
					.createdAt(user.getCreatedAt())
					.build();
			entries.add(entry);
		}

		java.util.Comparator<LeaderboardEntryDto> comp;
		if ("games".equals(sort)) {
			comp = java.util.Comparator.comparing(LeaderboardEntryDto::getGamesPlayed).reversed()
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getScore).reversed())
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getAccuracy).reversed());
		} else if ("accuracy".equals(sort)) {
			comp = java.util.Comparator.comparing(LeaderboardEntryDto::getAccuracy).reversed()
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getScore).reversed())
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getGamesPlayed).reversed());
		} else {
			comp = java.util.Comparator.comparing(LeaderboardEntryDto::getScore).reversed()
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getAccuracy).reversed())
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getGamesPlayed).reversed());
		}
		
		comp = comp.thenComparing(e -> e.getCreatedAt() != null ? e.getCreatedAt() : java.time.LocalDateTime.MAX);
		entries.sort(comp);

		long currentRank = startRank;
		for (int i = 0; i < entries.size(); i++) {
			if (i > 0) {
				LeaderboardEntryDto prev = entries.get(i - 1);
				LeaderboardEntryDto curr = entries.get(i);
				// Check if they are exactly tied on all displayed metrics
				boolean tied = prev.getScore().equals(curr.getScore()) &&
							   prev.getAccuracy().equals(curr.getAccuracy()) &&
							   prev.getGamesPlayed().equals(curr.getGamesPlayed());
				if (tied && (prev.getCreatedAt() == null || prev.getCreatedAt().equals(curr.getCreatedAt()))) {
					curr.setRank(prev.getRank());
				} else {
					curr.setRank(startRank + i);
				}
			} else {
				entries.get(i).setRank(startRank + i);
			}
		}
		return new PageImpl<>(entries, pageable, usersPage.getTotalElements());
	}

	private Page<LeaderboardEntryDto> getCategoryLeaderboard(String search, String category, String sortBy,
			Pageable pageable) {
		Long categoryId = null;
		try {
			categoryId = Long.parseLong(category);
		} catch (NumberFormatException ignored) {
		}

		if (categoryId == null && categoryRepository != null) {
			categoryId = categoryRepository.findBySlugIgnoreCaseOrNameIgnoreCase(category, category)
					.map(c -> c.getId())
					.orElse(null);
		}

		if (categoryId == null)
			return new PageImpl<>(new ArrayList<>(), pageable, 0);
		Page<PlayerCategoryStats> statsPage;
		String sort = sortBy != null ? sortBy.toLowerCase().trim() : "score";

		if ("games".equals(sort))
			statsPage = playerCategoryStatsRepository.findByCategoryLeaderboardByGames(categoryId, search, pageable);
		else
			statsPage = playerCategoryStatsRepository.findByCategoryLeaderboardByScore(categoryId, search, pageable);
		List<LeaderboardEntryDto> entries = new ArrayList<>();
		long startRank = (long) pageable.getPageNumber() * pageable.getPageSize() + 1;
		List<PlayerCategoryStats> content = statsPage.getContent();

		for (int i = 0; i < content.size(); i++) {
			PlayerCategoryStats stats = content.get(i);
			long rank = startRank + i;
			java.util.UUID uId = stats.getUser() != null ? stats.getUser().getId() : null;

			double catAccuracy = 0.0;
			if (uId != null && categoryId != null && gameAnswerRepository != null) {
				List<GameAnswer> catAns = gameAnswerRepository.findByUserIdAndCategoryId(uId, categoryId);
				if (!catAns.isEmpty()) {
					long cCorrect = catAns.stream().filter(ga -> Boolean.TRUE.equals(ga.getIsCorrect())).count();
					catAccuracy = Math.round(((double) cCorrect / catAns.size() * 100.0) * 10.0) / 10.0;
				}
			}

			LeaderboardEntryDto entry = LeaderboardEntryDto.builder()
					.rank(0L) // Will be set after sorting
					.id(uId)
					.nickname(stats.getUser() != null ? stats.getUser().getNickname() : null)
					.avatarUrl(stats.getUser() != null ? stats.getUser().getAvatarUrl() : null)
					.score(stats.getTotalScore() != null ? stats.getTotalScore() : 0L)
					.totalWins(0)
					.gamesPlayed(stats.getTotalGames() != null ? stats.getTotalGames() : 0)
					.accuracy(catAccuracy)
					.movementType("same")
					.movementValue(0)
					.createdAt(stats.getUser() != null ? stats.getUser().getCreatedAt() : null)
					.build();
			entries.add(entry);
		}

		java.util.Comparator<LeaderboardEntryDto> comp;
		if ("games".equals(sort)) {
			comp = java.util.Comparator.comparing(LeaderboardEntryDto::getGamesPlayed).reversed()
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getScore).reversed())
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getAccuracy).reversed());
		} else if ("accuracy".equals(sort)) {
			comp = java.util.Comparator.comparing(LeaderboardEntryDto::getAccuracy).reversed()
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getScore).reversed())
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getGamesPlayed).reversed());
		} else {
			comp = java.util.Comparator.comparing(LeaderboardEntryDto::getScore).reversed()
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getAccuracy).reversed())
					.thenComparing(java.util.Comparator.comparing(LeaderboardEntryDto::getGamesPlayed).reversed());
		}

		comp = comp.thenComparing(e -> e.getCreatedAt() != null ? e.getCreatedAt() : java.time.LocalDateTime.MAX);
		entries.sort(comp);

		long currentRank = startRank;
		for (int i = 0; i < entries.size(); i++) {
			if (i > 0) {
				LeaderboardEntryDto prev = entries.get(i - 1);
				LeaderboardEntryDto curr = entries.get(i);
				boolean tied = prev.getScore().equals(curr.getScore()) &&
							   prev.getAccuracy().equals(curr.getAccuracy()) &&
							   prev.getGamesPlayed().equals(curr.getGamesPlayed());
				if (tied && (prev.getCreatedAt() == null || prev.getCreatedAt().equals(curr.getCreatedAt()))) {
					curr.setRank(prev.getRank());
				} else {
					curr.setRank(startRank + i);
				}
			} else {
				entries.get(i).setRank(startRank + i);
			}
		}
		return new PageImpl<>(entries, pageable, statsPage.getTotalElements());
	}
}
