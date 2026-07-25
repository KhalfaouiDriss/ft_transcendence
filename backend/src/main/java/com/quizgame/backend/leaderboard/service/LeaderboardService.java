package com.quizgame.backend.leaderboard.service;

import com.quizgame.backend.leaderboard.dto.LeaderboardEntryDto;
import com.quizgame.backend.leaderboard.entity.PlayerStats;
import com.quizgame.backend.leaderboard.repository.PlayerStatsRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class LeaderboardService {

	private final PlayerStatsRepository playerStatsRepository;

	public LeaderboardService(PlayerStatsRepository playerStatsRepository) {
		this.playerStatsRepository = playerStatsRepository;
	}

	@Transactional(readOnly = true)
	public Page<LeaderboardEntryDto> getLeaderboard(Pageable pageable) {
		Page<PlayerStats> statsPage = playerStatsRepository.findAllByOrderByTotalScoreDesc(pageable);
		List<LeaderboardEntryDto> entries = new ArrayList<>();

		long startRank = (long) pageable.getPageNumber() * pageable.getPageSize() + 1;
		List<PlayerStats> content = statsPage.getContent();

		for (int i = 0; i < content.size(); i++) {
			PlayerStats stats = content.get(i);
			long rank = startRank + i;

			double winRate = 0.0;
			if (stats.getTotalRooms() != null && stats.getTotalRooms() > 0)
				winRate = Math.round(((double) stats.getTotalWins() / stats.getTotalRooms() * 100.0) * 100.0) / 100.0;
			LeaderboardEntryDto entry = LeaderboardEntryDto.builder()
					.rank(rank)
					.userId(stats.getUserId())
					.nickname(stats.getUser() != null ? stats.getUser().getNickname() : null)
					.avatarUrl(stats.getUser() != null ? stats.getUser().getAvatarUrl() : null)
					.totalScore(stats.getTotalScore())
					.totalWins(stats.getTotalWins())
					.totalRooms(stats.getTotalRooms())
					.winRate(winRate)
					.build();
			entries.add(entry);
		}
		return new PageImpl<>(entries, pageable, statsPage.getTotalElements());
	}
}
