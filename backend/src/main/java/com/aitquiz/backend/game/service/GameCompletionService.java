package com.aitquiz.backend.game.service;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.game.entity.Game;
import com.aitquiz.backend.game.entity.GameAnswer;
import com.aitquiz.backend.game.entity.GameStatus;
import com.aitquiz.backend.game.repository.GameAnswerRepository;
import com.aitquiz.backend.game.repository.GameRepository;
import com.aitquiz.backend.leaderboard.service.PlayerStatsService;
import com.aitquiz.backend.leaderboard.service.PlayerStatsService.PlayerGameResult;
import com.aitquiz.backend.room.entity.RoomParticipant;
import com.aitquiz.backend.room.entity.RoomStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Slf4j
public class GameCompletionService {

	private final GameRepository gameRepository;
	private final GameAnswerRepository gameAnswerRepository;
	private final PlayerStatsService playerStatsService;

	public GameCompletionService(GameRepository gameRepository,
			GameAnswerRepository gameAnswerRepository,
			PlayerStatsService playerStatsService) {
		this.gameRepository = gameRepository;
		this.gameAnswerRepository = gameAnswerRepository;
		this.playerStatsService = playerStatsService;
	}

	@Transactional
	public void finishByRoomCode(String roomCode) {
		gameRepository.findByRoomCodeForCompletion(roomCode).ifPresent(this::finish);
	}

	private void finish(Game game) {
		if (game.getStatsRecordedAt() != null)
			return;
		game.setStatus(GameStatus.FINISHED);
		if (game.getEndedAt() == null)
			game.setEndedAt(LocalDateTime.now());
		game.getRoom().setStatus(RoomStatus.FINISHED);

		List<RoomParticipant> participants = game.getRoom().getParticipants();
		Map<UUID, ResultAccumulator> resultsByUser = new LinkedHashMap<>();
		Map<UUID, Integer> previousRanks = new LinkedHashMap<>();
		if (participants != null) {
			for (RoomParticipant participant : participants) {
				if (participant.getUser() == null)
					continue;
				UUID userId = participant.getUser().getId();
				resultsByUser.put(userId, new ResultAccumulator());
				previousRanks.put(userId, playerStatsService.getCurrentGlobalRankIfRanked(userId));
			}
		}

		List<GameAnswer> answers = gameAnswerRepository.findByGameId(game.getId());
		if (answers != null) {
			for (GameAnswer answer : answers) {
				if (answer.getUser() == null)
					continue;
				ResultAccumulator result = resultsByUser.get(answer.getUser().getId());
				if (result != null) {
					result.score += answer.getPointsEarned() != null ? answer.getPointsEarned() : 0;
					result.totalAnswers++;
					if (Boolean.TRUE.equals(answer.getIsCorrect()))
						result.correctAnswers++;
				}
			}
		}
		Category category = game.getRoom().getCategoryEntity();
		List<PlayerGameResult> results = new ArrayList<>(resultsByUser.size());
		resultsByUser.forEach((userId, result) -> results.add(
				new PlayerGameResult(userId, result.score, result.totalAnswers, result.correctAnswers)));
		playerStatsService.recordGameResults(results, category);
		game.setStatsRecordedAt(LocalDateTime.now());

		if (participants != null) {
			for (RoomParticipant participant : participants) {
				if (participant.getUser() == null)
					continue;
				UUID userId = participant.getUser().getId();
				participant.setPreviousGlobalRank(previousRanks.get(userId));
				participant.setNewGlobalRank(playerStatsService.getCurrentGlobalRank(userId));
			}
		}
		log.info("Game {} finished for room {}. Denormalized stats updated.",
				game.getId(), game.getRoom().getCode());
	}

	private static final class ResultAccumulator {
		private int score;
		private int totalAnswers;
		private int correctAnswers;
	}
}
