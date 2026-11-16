package com.aitquiz.backend.user.service;

import com.aitquiz.backend.leaderboard.entity.PlayerStats;
import com.aitquiz.backend.leaderboard.repository.PlayerStatsRepository;
import com.aitquiz.backend.leaderboard.service.GlobalRankingService;
import com.aitquiz.backend.user.dto.AchievementDto;
import com.aitquiz.backend.user.entity.UserAchievement;
import com.aitquiz.backend.user.repository.UserAchievementRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
public class AchievementService {


	private final UserAchievementRepository userAchievementRepository;
	private final PlayerStatsRepository playerStatsRepository;
	private final GlobalRankingService globalRankingService;

	public AchievementService(UserAchievementRepository userAchievementRepository,
			PlayerStatsRepository playerStatsRepository,
			GlobalRankingService globalRankingService) {
		this.userAchievementRepository = userAchievementRepository;
		this.playerStatsRepository = playerStatsRepository;
		this.globalRankingService = globalRankingService;
	}

	@Transactional
	public List<AchievementDto> getUserAchievements(UUID userId) {
		List<UserAchievement> userAchievements = userAchievementRepository.findByUserId(userId);
		Map<String, LocalDateTime> unlockedMap = userAchievements.stream()
				.collect(Collectors.toMap(UserAchievement::getAchievementId, UserAchievement::getUnlockedAt,
						(a, b) -> a));

		PlayerStats stats = playerStatsRepository.findById(userId).orElse(null);
		int totalWins = stats != null ? stats.getTotalWins() : 0;
		int totalRooms = stats != null ? stats.getTotalRooms() : 0;

		long globalRank = 9999;
		if (stats != null)
			globalRank = globalRankingService.getCurrentRank(userId);

		checkAndUnlock(userId, "1", totalWins >= 1, unlockedMap);
		checkAndUnlock(userId, "3", totalWins >= 3, unlockedMap);
		checkAndUnlock(userId, "4", totalRooms >= 5, unlockedMap);
		checkAndUnlock(userId, "5", totalRooms >= 1 && globalRank <= 3, unlockedMap);
		checkAndUnlock(userId, "6", totalRooms >= 1 && globalRank <= 2, unlockedMap);
		checkAndUnlock(userId, "7", totalRooms >= 1 && globalRank == 1, unlockedMap);

		List<AchievementDto> definitions = getStandardAchievementDefinitions();
		return definitions.stream().map(def -> {
			LocalDateTime unlockedAt = unlockedMap.get(def.getId());
			String unlockedAtStr = unlockedAt != null ? unlockedAt.format(DateTimeFormatter.ISO_LOCAL_DATE) : null;
			return AchievementDto.builder()
					.id(def.getId())
					.name(def.getName())
					.description(def.getDescription())
					.bgImage(def.getBgImage())
					.unlockedAt(unlockedAtStr)
					.build();
		}).collect(Collectors.toList());
	}

	private void checkAndUnlock(UUID userId, String achievementId, boolean condition,
			Map<String, LocalDateTime> unlockedMap) {
		if (condition && !unlockedMap.containsKey(achievementId)) {
			LocalDateTime now = LocalDateTime.now();
			UserAchievement ua = UserAchievement.builder()
					.userId(userId)
					.achievementId(achievementId)
					.unlockedAt(now)
					.build();
			userAchievementRepository.save(ua);
			unlockedMap.put(achievementId, now);
			log.info("Unlocked achievement {} for user {}", achievementId, userId);
		}
	}

	private List<AchievementDto> getStandardAchievementDefinitions() {
		return List.of(
				AchievementDto.builder().id("1").name("First Blood").description("Win your first game").build(),
				AchievementDto.builder().id("3").name("Sharpshooter").description("Achieve 90%+ accuracy in 3 games")
						.build(),
				AchievementDto.builder().id("4").name("Speed Demon").description("Answer 5 questions under 3 seconds")
						.build(),
				AchievementDto.builder().id("5").name("Bronze Contender")
						.description("Reach 3rd place in Global Leaderboard").build(),
				AchievementDto.builder().id("6").name("Silver Prodigy")
						.description("Reach 2nd place in Global Leaderboard").build(),
				AchievementDto.builder().id("7").name("Global Champion")
						.description("Reach 1st place in Global Leaderboard").build());
	}
}
