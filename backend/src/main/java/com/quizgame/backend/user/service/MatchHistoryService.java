package com.quizgame.backend.user.service;

import com.quizgame.backend.game.entity.Game;
import com.quizgame.backend.game.entity.GameAnswer;
import com.quizgame.backend.game.repository.GameAnswerRepository;
import com.quizgame.backend.game.repository.GameRepository;
import com.quizgame.backend.room.entity.RoomParticipant;
import com.quizgame.backend.user.dto.MatchHistoryDto;
import com.quizgame.backend.user.dto.MatchOpponentDto;
import com.quizgame.backend.user.entity.User;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.quizgame.backend.leaderboard.repository.PlayerStatsRepository;
import com.quizgame.backend.user.repository.UserRepository;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

import com.quizgame.backend.common.exception.ResourceNotFoundException;
import com.quizgame.backend.game.entity.Game;
import com.quizgame.backend.user.dto.MatchPersonalStatsDto;

@Service
public class MatchHistoryService {

	private final GameRepository gameRepository;
	private final GameAnswerRepository gameAnswerRepository;
	private final UserRepository userRepository;
	private final PlayerStatsRepository playerStatsRepository;

	public MatchHistoryService(GameRepository gameRepository, GameAnswerRepository gameAnswerRepository,
			UserRepository userRepository, PlayerStatsRepository playerStatsRepository) {
		this.gameRepository = gameRepository;
		this.gameAnswerRepository = gameAnswerRepository;
		this.userRepository = userRepository;
		this.playerStatsRepository = playerStatsRepository;
	}

	@Transactional(readOnly = true)
	public List<MatchHistoryDto> getUserMatchHistory(UUID userId) {
		List<Game> recentGames = gameRepository.findRecentFinishedGamesByUserId(userId, PageRequest.of(0, 10));

		return recentGames.stream().map(game -> {
			List<GameAnswer> answers = gameAnswerRepository.findByGameId(game.getId());
			Map<UUID, Integer> scoreByUser = answers.stream()
					.collect(Collectors.groupingBy(
							ga -> ga.getUser().getId(),
							Collectors.summingInt(GameAnswer::getPointsEarned)));

			Set<User> participantsSet = new LinkedHashSet<>();
			if (answers != null)
				answers.stream()
						.map(GameAnswer::getUser)
						.filter(Objects::nonNull)
						.forEach(participantsSet::add);
			if (game.getRoom() != null && game.getRoom().getParticipants() != null)
				game.getRoom().getParticipants().stream()
						.map(RoomParticipant::getUser)
						.filter(Objects::nonNull)
						.forEach(participantsSet::add);

			List<PlayerGameResult> results = participantsSet.stream()
					.map(u -> new PlayerGameResult(u, scoreByUser.getOrDefault(u.getId(), 0)))
					.sorted(Comparator.comparingInt(PlayerGameResult::score).reversed())
					.toList();

			int userRank = 1;
			List<MatchOpponentDto> opponents = new ArrayList<>();
			for (int i = 0; i < results.size(); i++) {
				PlayerGameResult res = results.get(i);
				int rank = i + 1;
				if (res.user().getId().equals(userId))
					userRank = rank;
				opponents.add(MatchOpponentDto.builder()
						.name(res.user().getNickname() != null && !res.user().getNickname().isBlank() 
								? res.user().getNickname() : "Player")
						.avatar(res.user().getAvatarUrl() != null ? res.user().getAvatarUrl() : "")
						.rank(rank)
						.score(res.score())
						.build());
			}

			String gameName = (game.getRoom() != null && game.getRoom().getName() != null)
					? game.getRoom().getName()
					: "Quiz Arena";

			String formattedDate = formatDate(game.getStartedAt());

			return MatchHistoryDto.builder()
					.id(game.getId().toString())
					.name(gameName)
					.date(formattedDate)
					.userRank(userRank)
					.opponents(opponents)
					.build();
		}).collect(Collectors.toList());
	}

	private String formatDate(LocalDateTime dateTime) {
		if (dateTime == null)
			return "Recently";
		LocalDateTime now = LocalDateTime.now();
		Duration duration = Duration.between(dateTime, now);
		long days = duration.toDays();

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

	@Transactional(readOnly = true)
	public MatchPersonalStatsDto getMatchPersonalStats(UUID userId, String gameIdOrCode) {
		UUID actualGameId;
		try {
			actualGameId = UUID.fromString(gameIdOrCode);
		} catch (IllegalArgumentException e) {
			Game game = gameRepository.findByRoomCode(gameIdOrCode)
					.orElseThrow(() -> new ResourceNotFoundException("Game not found for room code: " + gameIdOrCode));
			actualGameId = game.getId();
		}

		List<GameAnswer> answers = gameAnswerRepository.findByGameIdAndUserId(actualGameId, userId);
		
		int correctAnswers = 0;
		int incorrectAnswers = 0;
		int score = 0;
		int bestStreak = 0;
		int currentStreak = 0;

		for (GameAnswer answer : answers) {
			if (Boolean.TRUE.equals(answer.getIsCorrect())) {
				correctAnswers++;
				currentStreak++;
				bestStreak = Math.max(bestStreak, currentStreak);
			} else {
				incorrectAnswers++;
				currentStreak = 0;
			}
			score += (answer.getPointsEarned() != null) ? answer.getPointsEarned() : 0;
		}

		int accuracy = 0;
		if (answers.size() > 0) {
			accuracy = (int) Math.round(((double) correctAnswers / answers.size()) * 100);
		}

		double avgSpeedSeconds = 0.0;
		if (!answers.isEmpty()) {
			long totalMs = 0;
			for (GameAnswer answer : answers) {
				totalMs += (answer.getTimeTakenMs() != null) ? answer.getTimeTakenMs() : 0;
			}
			avgSpeedSeconds = (double) totalMs / answers.size() / 1000.0;
			avgSpeedSeconds = Math.round(avgSpeedSeconds * 10.0) / 10.0;
		}

		// Calculate real global ranks
		int previousRank = 0;
		int newRank = 0;
		int rankGained = 0;
		long currentTotalScore = 0;

		User user = userRepository.findById(userId).orElse(null);
		if (user != null) {
			var playerStats = playerStatsRepository.findById(userId).orElse(null);
			if (playerStats != null) {
				currentTotalScore = playerStats.getTotalScore();
				long currentScore = playerStats.getTotalScore();
				int currentRooms = playerStats.getTotalRooms();

				// Current (new) rank
				newRank = (int) playerStatsRepository.countOrdinalRank(currentScore, currentRooms, user.getCreatedAt(), userId) + 1;

				// Previous rank: simulate what the rank was before this match's score was added
				long prevScore = Math.max(0, currentScore - score);
				int prevRooms = Math.max(0, currentRooms - 1);
				previousRank = (int) playerStatsRepository.countOrdinalRank(prevScore, prevRooms, user.getCreatedAt(), userId) + 1;

				// Positive = climbed, negative = dropped, zero = stayed
				rankGained = previousRank - newRank;
			}
		}

		return MatchPersonalStatsDto.builder()
				.score(score)
				.pointsGained(score)
				.correctAnswers(correctAnswers)
				.incorrectAnswers(incorrectAnswers)
				.accuracy(accuracy)
				.avgSpeedSeconds(avgSpeedSeconds)
				.bestStreak(bestStreak)
				.categoryPerformance(new HashMap<>())
				.previousRank(previousRank)
				.newRank(newRank)
				.rankGained(rankGained)
				.currentTotalScore(currentTotalScore)
				.build();
	}
}
