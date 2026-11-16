package com.aitquiz.backend.user.service;

import com.aitquiz.backend.game.entity.Game;
import com.aitquiz.backend.game.entity.GameAnswer;
import com.aitquiz.backend.game.repository.GameAnswerRepository;
import com.aitquiz.backend.game.repository.GameRepository;
import com.aitquiz.backend.leaderboard.repository.PlayerStatsRepository;
import com.aitquiz.backend.leaderboard.service.GlobalRankingService;
import com.aitquiz.backend.room.entity.RoomParticipant;
import com.aitquiz.backend.user.dto.MatchHistoryDto;
import com.aitquiz.backend.user.dto.MatchOpponentDto;
import com.aitquiz.backend.user.dto.MatchPersonalStatsDto;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class MatchHistoryService {

	private final GameRepository gameRepository;
	private final GameAnswerRepository gameAnswerRepository;
	private final MatchPersonalStatsService personalStatsService;

	@Autowired
	public MatchHistoryService(GameRepository gameRepository,
			GameAnswerRepository gameAnswerRepository,
			MatchPersonalStatsService personalStatsService) {
		this.gameRepository = gameRepository;
		this.gameAnswerRepository = gameAnswerRepository;
		this.personalStatsService = personalStatsService;
	}

	public MatchHistoryService(GameRepository gameRepository,
			GameAnswerRepository gameAnswerRepository,
			UserRepository userRepository,
			PlayerStatsRepository playerStatsRepository) {
		this(gameRepository, gameAnswerRepository,
				new MatchPersonalStatsService(gameRepository, gameAnswerRepository,
						userRepository, playerStatsRepository,
						new GlobalRankingService(userRepository, playerStatsRepository)));
	}

	@Transactional(readOnly = true)
	public List<MatchHistoryDto> getUserMatchHistory(UUID userId) {
		List<Game> recentGames = gameRepository.findRecentFinishedGamesByUserId(userId, PageRequest.of(0, 10));
		return recentGames.stream()
				.map(game -> toHistoryDto(game, userId))
				.toList();
	}

	public MatchPersonalStatsDto getMatchPersonalStats(UUID userId, String gameIdOrCode) {
		return personalStatsService.getStats(userId, gameIdOrCode);
	}

	private MatchHistoryDto toHistoryDto(Game game, UUID userId) {
		List<GameAnswer> answers = gameAnswerRepository.findByGameId(game.getId());
		Map<UUID, Integer> scoreByUser = answers.stream()
				.collect(Collectors.groupingBy(
						answer -> answer.getUser().getId(),
						Collectors.summingInt(GameAnswer::getPointsEarned)));

		Set<User> participants = new LinkedHashSet<>();
		answers.stream().map(GameAnswer::getUser).filter(Objects::nonNull).forEach(participants::add);
		if (game.getRoom() != null && game.getRoom().getParticipants() != null) {
			game.getRoom().getParticipants().stream()
					.map(RoomParticipant::getUser)
					.filter(Objects::nonNull)
					.forEach(participants::add);
		}

		List<PlayerGameResult> results = participants.stream()
				.map(user -> new PlayerGameResult(user, scoreByUser.getOrDefault(user.getId(), 0)))
				.sorted(Comparator.comparingInt(PlayerGameResult::score).reversed())
				.toList();
		int userRank = 1;
		List<MatchOpponentDto> opponents = new ArrayList<>();
		for (int index = 0; index < results.size(); index++) {
			PlayerGameResult result = results.get(index);
			int rank = index + 1;
			if (result.user().getId().equals(userId))
				userRank = rank;
			opponents.add(toOpponentDto(result, rank));
		}

		String gameName = game.getRoom() != null && game.getRoom().getName() != null
				? game.getRoom().getName() : "Quiz Arena";
		return MatchHistoryDto.builder()
				.id(game.getId().toString())
				.name(gameName)
				.date(formatDate(game.getStartedAt()))
				.userRank(userRank)
				.opponents(opponents)
				.build();
	}

	private MatchOpponentDto toOpponentDto(PlayerGameResult result, int rank) {
		User user = result.user();
		String name = user.getNickname() != null && !user.getNickname().isBlank()
				? user.getNickname() : "Player";
		String avatar = user.getAvatarUrl() != null ? user.getAvatarUrl()
				: "https://api.dicebear.com/7.x/avataaars/svg?seed=" + user.getId();
		return MatchOpponentDto.builder()
				.name(name)
				.avatar(avatar)
				.rank(rank)
				.score(result.score())
				.build();
	}

	private String formatDate(LocalDateTime dateTime) {
		if (dateTime == null)
			return "Recently";
		long days = Duration.between(dateTime, LocalDateTime.now()).toDays();
		if (days == 0)
			return "Today";
		if (days == 1)
			return "Yesterday";
		if (days < 7)
			return days + " days ago";
		return dateTime.format(DateTimeFormatter.ofPattern("MMM d, yyyy"));
	}

	private record PlayerGameResult(User user, int score) {
	}
}
