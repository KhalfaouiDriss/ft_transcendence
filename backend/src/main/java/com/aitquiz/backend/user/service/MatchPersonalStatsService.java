package com.aitquiz.backend.user.service;

import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.game.entity.Game;
import com.aitquiz.backend.game.entity.GameAnswer;
import com.aitquiz.backend.game.entity.GameStatus;
import com.aitquiz.backend.game.repository.GameAnswerRepository;
import com.aitquiz.backend.game.repository.GameRepository;
import com.aitquiz.backend.leaderboard.entity.PlayerStats;
import com.aitquiz.backend.leaderboard.repository.PlayerStatsRepository;
import com.aitquiz.backend.leaderboard.service.GlobalRankingService;
import com.aitquiz.backend.room.entity.RoomParticipant;
import com.aitquiz.backend.user.dto.MatchPersonalStatsDto;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.UUID;

@Service
public class MatchPersonalStatsService {

	private final GameRepository gameRepository;
	private final GameAnswerRepository gameAnswerRepository;
	private final UserRepository userRepository;
	private final PlayerStatsRepository playerStatsRepository;
	private final GlobalRankingService globalRankingService;

	public MatchPersonalStatsService(GameRepository gameRepository,
			GameAnswerRepository gameAnswerRepository,
			UserRepository userRepository,
			PlayerStatsRepository playerStatsRepository,
			GlobalRankingService globalRankingService) {
		this.gameRepository = gameRepository;
		this.gameAnswerRepository = gameAnswerRepository;
		this.userRepository = userRepository;
		this.playerStatsRepository = playerStatsRepository;
		this.globalRankingService = globalRankingService;
	}

	@Transactional(readOnly = true)
	public MatchPersonalStatsDto getStats(UUID userId, String gameIdOrCode) {
		Game game = findGame(gameIdOrCode);
		List<GameAnswer> answers = gameAnswerRepository.findByGameIdAndUserId(game.getId(), userId);
		AnswerSummary summary = summarize(answers);
		RankSummary ranks = calculateRanks(userId, game);

		return MatchPersonalStatsDto.builder()
				.score(summary.score())
				.pointsGained(summary.score())
				.correctAnswers(summary.correctAnswers())
				.incorrectAnswers(summary.incorrectAnswers())
				.accuracy(summary.accuracy())
				.avgSpeedSeconds(summary.averageSpeedSeconds())
				.bestStreak(summary.bestStreak())
				.categoryPerformance(new HashMap<>())
				.previousRank(ranks.previousRank())
				.newRank(ranks.newRank())
				.rankGained(ranks.rankGained())
				.currentTotalScore(ranks.currentTotalScore())
				.build();
	}

	private Game findGame(String gameIdOrCode) {
		try {
			UUID gameId = UUID.fromString(gameIdOrCode);
			return gameRepository.findById(gameId)
					.orElseThrow(() -> new ResourceNotFoundException("Game not found: " + gameIdOrCode));
		} catch (IllegalArgumentException ignored) {
			return gameRepository.findByRoomCode(gameIdOrCode)
					.orElseThrow(() -> new ResourceNotFoundException(
							"Game not found for room code: " + gameIdOrCode));
		}
	}

	private AnswerSummary summarize(List<GameAnswer> answers) {
		int correct = 0;
		int incorrect = 0;
		int score = 0;
		int bestStreak = 0;
		int currentStreak = 0;
		long totalMs = 0;
		for (GameAnswer answer : answers) {
			if (Boolean.TRUE.equals(answer.getIsCorrect())) {
				correct++;
				currentStreak++;
				bestStreak = Math.max(bestStreak, currentStreak);
			} else {
				incorrect++;
				currentStreak = 0;
			}
			score += answer.getPointsEarned() != null ? answer.getPointsEarned() : 0;
			totalMs += answer.getTimeTakenMs() != null ? answer.getTimeTakenMs() : 0;
		}

		int accuracy = answers.isEmpty() ? 0 : (int) Math.round((double) correct / answers.size() * 100);
		double averageSpeed = answers.isEmpty() ? 0.0
				: Math.round(((double) totalMs / answers.size() / 1000.0) * 10.0) / 10.0;
		return new AnswerSummary(correct, incorrect, score, bestStreak, accuracy, averageSpeed);
	}

	private RankSummary calculateRanks(UUID userId, Game game) {
		User user = userRepository.findById(userId).orElse(null);
		if (user == null)
			return new RankSummary(null, 0, null, 0);

		RoomParticipant participant = game.getRoom().getParticipants().stream()
				.filter(item -> item.getUser() != null && item.getUser().getId().equals(userId))
				.findFirst()
				.orElse(null);
		PlayerStats playerStats = playerStatsRepository.findById(userId).orElse(null);
		long answerScoreTotal = gameAnswerRepository.findByUserIdOrderByAnsweredAtAsc(userId).stream()
				.mapToLong(answer -> answer.getPointsEarned() != null ? answer.getPointsEarned() : 0L)
				.sum();
		long finishedGameCount = gameRepository.countGamesByUserIdAndStatus(userId, GameStatus.FINISHED);
		int gamesIncludingCurrent = (int) finishedGameCount + (game.getStatus() == GameStatus.FINISHED ? 0 : 1);
		long currentScore = Math.max(
				playerStats != null && playerStats.getTotalScore() != null ? playerStats.getTotalScore() : 0L,
				answerScoreTotal);
		int currentRooms = Math.max(
				playerStats != null && playerStats.getTotalRooms() != null ? playerStats.getTotalRooms() : 0,
				gamesIncludingCurrent);

		if (participant != null && participant.getNewGlobalRank() != null) {
			Integer previousRank = participant.getPreviousGlobalRank();
			int newRank = participant.getNewGlobalRank();
			Integer gained = previousRank != null ? previousRank - newRank : null;
			return new RankSummary(previousRank, newRank, gained, currentScore);
		}

		int newRank = globalRankingService.calculateRank(
				userId, currentScore, currentRooms, user.getCreatedAt());
		return new RankSummary(null, newRank, null, currentScore);
	}

	private record AnswerSummary(int correctAnswers, int incorrectAnswers, int score,
			int bestStreak, int accuracy, double averageSpeedSeconds) {
	}

	private record RankSummary(Integer previousRank, int newRank, Integer rankGained, long currentTotalScore) {
	}
}
