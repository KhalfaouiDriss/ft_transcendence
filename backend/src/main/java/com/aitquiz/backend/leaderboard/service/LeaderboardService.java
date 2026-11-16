package com.aitquiz.backend.leaderboard.service;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.category.repository.CategoryRepository;
import com.aitquiz.backend.leaderboard.dto.LeaderboardEntryDto;
import com.aitquiz.backend.leaderboard.entity.PlayerCategoryStats;
import com.aitquiz.backend.leaderboard.entity.PlayerStats;
import com.aitquiz.backend.leaderboard.repository.PlayerCategoryStatsRepository;
import com.aitquiz.backend.leaderboard.repository.PlayerStatsRepository;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class LeaderboardService {

	public static final int MAX_PAGE_SIZE = 100;

	private final UserRepository userRepository;
	private final PlayerStatsRepository playerStatsRepository;
	private final PlayerCategoryStatsRepository playerCategoryStatsRepository;
	private final CategoryRepository categoryRepository;

	public LeaderboardService(UserRepository userRepository,
			PlayerStatsRepository playerStatsRepository,
			PlayerCategoryStatsRepository playerCategoryStatsRepository,
			CategoryRepository categoryRepository) {
		this.userRepository = userRepository;
		this.playerStatsRepository = playerStatsRepository;
		this.playerCategoryStatsRepository = playerCategoryStatsRepository;
		this.categoryRepository = categoryRepository;
	}

	@Transactional(readOnly = true)
	public Page<LeaderboardEntryDto> getLeaderboard(Pageable pageable) {
		validatePageRequest(pageable.getPageNumber(), pageable.getPageSize());
		return buildLeaderboard(null, null, SortOption.SCORE, pageable);
	}

	@Transactional(readOnly = true)
	public Page<LeaderboardEntryDto> getLeaderboard(String search, String category, String sortBy,
			int page, int size) {
		validatePageRequest(page, size);
		Pageable pageable = PageRequest.of(page, size);
		return buildLeaderboard(search, category, resolveSort(sortBy), pageable);
	}

	private Page<LeaderboardEntryDto> buildLeaderboard(String search, String category,
			SortOption sort, Pageable pageable) {
		List<RankedPlayer> players;
		if (hasCategoryFilter(category)) {
			Optional<Long> categoryId = resolveCategoryId(category.trim());
			if (categoryId.isEmpty())
				return Page.empty(pageable);
			players = loadCategoryPlayers(categoryId.get());
		} else {
			players = loadGlobalPlayers();
		}

		assignCanonicalRanks(players);
		List<RankedPlayer> visiblePlayers = players.stream()
				.filter(player -> matchesSearch(player, search))
				.sorted(displayComparator(sort))
				.toList();

		long offset = pageable.getOffset();
		int fromIndex = offset >= visiblePlayers.size() ? visiblePlayers.size() : (int) offset;
		int toIndex = Math.min(fromIndex + pageable.getPageSize(), visiblePlayers.size());
		List<LeaderboardEntryDto> pageContent = visiblePlayers.subList(fromIndex, toIndex).stream()
				.map(this::toDto)
				.toList();
		return new PageImpl<>(pageContent, pageable, visiblePlayers.size());
	}

	private List<RankedPlayer> loadGlobalPlayers() {
		Map<UUID, PlayerStats> statsByUser = playerStatsRepository.findAll().stream()
				.collect(Collectors.toMap(PlayerStats::getUserId, Function.identity()));
		List<RankedPlayer> players = new ArrayList<>();
		for (User user : userRepository.findAll()) {
			PlayerStats stats = statsByUser.get(user.getId());
			long score = stats != null && stats.getTotalScore() != null ? stats.getTotalScore() : 0L;
			int wins = stats != null && stats.getTotalWins() != null ? stats.getTotalWins() : 0;
			int games = stats != null && stats.getTotalRooms() != null ? stats.getTotalRooms() : 0;
			long totalAnswers = stats != null && stats.getTotalAnswers() != null ? stats.getTotalAnswers() : 0L;
			long correctAnswers = stats != null && stats.getCorrectAnswers() != null ? stats.getCorrectAnswers() : 0L;
			players.add(new RankedPlayer(user.getId(), user.getNickname(), user.getAvatarUrl(), score, wins, games,
					percentage(correctAnswers, totalAnswers), user.getCreatedAt(), 0));
		}
		return players;
	}

	private List<RankedPlayer> loadCategoryPlayers(long categoryId) {
		List<RankedPlayer> players = new ArrayList<>();
		for (PlayerCategoryStats stats : playerCategoryStatsRepository.findByIdCategoryId(categoryId)) {
			User user = stats.getUser();
			if (user == null)
				continue;
			long score = stats.getTotalScore() != null ? stats.getTotalScore() : 0L;
			int wins = stats.getTotalWins() != null ? stats.getTotalWins() : 0;
			int games = stats.getTotalGames() != null ? stats.getTotalGames() : 0;
			long totalAnswers = stats.getTotalAnswers() != null ? stats.getTotalAnswers() : 0L;
			long correctAnswers = stats.getCorrectAnswers() != null ? stats.getCorrectAnswers() : 0L;
			players.add(new RankedPlayer(user.getId(), user.getNickname(), user.getAvatarUrl(), score, wins, games,
					percentage(correctAnswers, totalAnswers), user.getCreatedAt(), 0));
		}
		return players;
	}

	private static void assignCanonicalRanks(List<RankedPlayer> players) {
		players.sort(canonicalComparator());
		for (int index = 0; index < players.size(); index++)
			players.set(index, players.get(index).withRank(index + 1L));
	}

	private static Comparator<RankedPlayer> canonicalComparator() {
		return Comparator.comparingLong(RankedPlayer::score).reversed()
				.thenComparingInt(RankedPlayer::gamesPlayed)
				.thenComparing(RankedPlayer::safeCreatedAt)
				.thenComparing(player -> player.id().toString());
	}

	private static Comparator<RankedPlayer> displayComparator(SortOption sort) {
		Comparator<RankedPlayer> stableEnding = Comparator.comparing(RankedPlayer::safeCreatedAt)
				.thenComparing(player -> player.id().toString());
		return switch (sort) {
			case SCORE -> Comparator.comparingLong(RankedPlayer::rank);
			case GAMES -> Comparator.comparingInt(RankedPlayer::gamesPlayed).reversed()
					.thenComparing(Comparator.comparingLong(RankedPlayer::score).reversed())
					.thenComparing(Comparator.comparingDouble(RankedPlayer::accuracy).reversed())
					.thenComparing(stableEnding);
			case ACCURACY -> Comparator.comparingDouble(RankedPlayer::accuracy).reversed()
					.thenComparing(Comparator.comparingLong(RankedPlayer::score).reversed())
					.thenComparing(Comparator.comparingInt(RankedPlayer::gamesPlayed).reversed())
					.thenComparing(stableEnding);
		};
	}

	private static boolean matchesSearch(RankedPlayer player, String search) {
		if (search == null || search.isBlank())
			return true;
		String nickname = player.nickname() != null ? player.nickname() : "";
		return nickname.toLowerCase(Locale.ROOT).contains(search.trim().toLowerCase(Locale.ROOT));
	}

	private static SortOption resolveSort(String value) {
		if (value == null || value.isBlank())
			return SortOption.SCORE;
		return switch (value.trim().toLowerCase(Locale.ROOT)) {
			case "score", "rank" -> SortOption.SCORE;
			case "games" -> SortOption.GAMES;
			case "accuracy" -> SortOption.ACCURACY;
			default -> throw new IllegalArgumentException(
					"Unsupported leaderboard sort: " + value
							+ ". Supported values: score (or rank), games, accuracy");
		};
	}

	private static boolean hasCategoryFilter(String category) {
		return category != null && !category.isBlank() && !"all".equalsIgnoreCase(category.trim());
	}

	private Optional<Long> resolveCategoryId(String category) {
		try {
			return Optional.of(Long.parseLong(category));
		} catch (NumberFormatException ignored) {
			return categoryRepository.findBySlugIgnoreCaseOrNameIgnoreCase(category, category)
					.map(Category::getId);
		}
	}

	private LeaderboardEntryDto toDto(RankedPlayer player) {
		return LeaderboardEntryDto.builder()
				.rank(player.rank())
				.id(player.id())
				.nickname(player.nickname())
				.avatarUrl(player.avatarUrl())
				.score(player.score())
				.totalWins(player.totalWins())
				.gamesPlayed(player.gamesPlayed())
				.accuracy(roundToOneDecimal(player.accuracy()))
				.createdAt(player.createdAt())
				.build();
	}

	private static double percentage(long part, long total) {
		return total > 0 ? (double) part * 100.0 / total : 0.0;
	}

	private static double roundToOneDecimal(double value) {
		return Math.round(value * 10.0) / 10.0;
	}

	private static void validatePageRequest(int page, int size) {
		if (page < 0)
			throw new IllegalArgumentException("Page index must not be negative");
		if (size < 1 || size > MAX_PAGE_SIZE)
			throw new IllegalArgumentException("Page size must be between 1 and " + MAX_PAGE_SIZE);
	}

	private enum SortOption {
		SCORE,
		GAMES,
		ACCURACY
	}

	private record RankedPlayer(UUID id, String nickname, String avatarUrl, long score, int totalWins,
			int gamesPlayed, double accuracy, LocalDateTime createdAt, long rank) {

		private RankedPlayer withRank(long newRank) {
			return new RankedPlayer(id, nickname, avatarUrl, score, totalWins, gamesPlayed, accuracy, createdAt, newRank);
		}

		private LocalDateTime safeCreatedAt() {
			return createdAt != null ? createdAt : LocalDateTime.MAX;
		}
	}
}
