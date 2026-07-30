package com.quizgame.backend.leaderboard.service;

import com.quizgame.backend.category.repository.CategoryRepository;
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

	public LeaderboardService(PlayerStatsRepository playerStatsRepository) {
		this(playerStatsRepository, null, null);
	}

	@Autowired
	public LeaderboardService(PlayerStatsRepository playerStatsRepository,
			PlayerCategoryStatsRepository playerCategoryStatsRepository,
			CategoryRepository categoryRepository) {
		this.playerStatsRepository = playerStatsRepository;
		this.playerCategoryStatsRepository = playerCategoryStatsRepository;
		this.categoryRepository = categoryRepository;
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
			PlayerStats stats = user.getPlayerStats();

			long score = stats != null ? stats.getTotalScore() : 0L;
			int totalWins = stats != null ? stats.getTotalWins() : 0;
			int gamesPlayed = stats != null ? stats.getTotalRooms() : 0;

			double accuracy = 0.0;
			if (gamesPlayed > 0)
				accuracy = Math.round(((double) totalWins / gamesPlayed * 100.0) * 100.0) / 100.0;
			LeaderboardEntryDto entry = LeaderboardEntryDto.builder()
					.rank(rank)
					.id(user.getId())
					.nickname(user.getNickname())
					.avatarUrl(user.getAvatarUrl())
					.score(score)
					.totalWins(totalWins)
					.gamesPlayed(gamesPlayed)
					.accuracy(accuracy)
					.movementType("same")
					.movementValue(0)
					.build();
			entries.add(entry);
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

		if ("games".equals(sort)) {
			statsPage = playerCategoryStatsRepository.findByCategoryLeaderboardByGames(categoryId, search, pageable);
		} else {
			statsPage = playerCategoryStatsRepository.findByCategoryLeaderboardByScore(categoryId, search, pageable);
		}
		List<LeaderboardEntryDto> entries = new ArrayList<>();
		long startRank = (long) pageable.getPageNumber() * pageable.getPageSize() + 1;
		List<PlayerCategoryStats> content = statsPage.getContent();

		for (int i = 0; i < content.size(); i++) {
			PlayerCategoryStats stats = content.get(i);
			long rank = startRank + i;
			LeaderboardEntryDto entry = LeaderboardEntryDto.builder()
					.rank(rank)
					.id(stats.getUser() != null ? stats.getUser().getId() : null)
					.nickname(stats.getUser() != null ? stats.getUser().getNickname() : null)
					.avatarUrl(stats.getUser() != null ? stats.getUser().getAvatarUrl() : null)
					.score(stats.getTotalScore())
					.totalWins(0)
					.gamesPlayed(stats.getTotalGames())
					.accuracy(0.0)
					.movementType("same")
					.movementValue(0)
					.build();
			entries.add(entry);
		}
		return new PageImpl<>(entries, pageable, statsPage.getTotalElements());
	}
}
