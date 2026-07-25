package com.quizgame.backend.leaderboard.service;

import com.quizgame.backend.category.entity.Category;
import com.quizgame.backend.leaderboard.entity.PlayerCategoryStats;
import com.quizgame.backend.leaderboard.entity.PlayerCategoryStatsId;
import com.quizgame.backend.leaderboard.entity.PlayerStats;
import com.quizgame.backend.leaderboard.repository.PlayerCategoryStatsRepository;
import com.quizgame.backend.leaderboard.repository.PlayerStatsRepository;
import com.quizgame.backend.user.entity.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
public class PlayerStatsService {

    private static final Logger log = LoggerFactory.getLogger(PlayerStatsService.class);

    private final PlayerStatsRepository playerStatsRepository;
    private final PlayerCategoryStatsRepository playerCategoryStatsRepository;

    public PlayerStatsService(PlayerStatsRepository playerStatsRepository,
                              PlayerCategoryStatsRepository playerCategoryStatsRepository) {
        this.playerStatsRepository = playerStatsRepository;
        this.playerCategoryStatsRepository = playerCategoryStatsRepository;
    }

    @Transactional
    public void recordGameResults(Map<User, Integer> userScores, Category category) {
        if (userScores.isEmpty()) {
            return;
        }

        int highestScore = userScores.values().stream().mapToInt(Integer::intValue).max().orElse(0);

        for (Map.Entry<User, Integer> entry : userScores.entrySet()) {
            User user = entry.getKey();
            int score = entry.getValue();
            boolean isWinner = score > 0 && score == highestScore;

            updatePlayerStats(user, score, isWinner);

            if (category != null) {
                updatePlayerCategoryStats(user, category, score);
            }
        }
    }

    private void updatePlayerStats(User user, int score, boolean isWinner) {
        PlayerStats stats = playerStatsRepository.findById(user.getId())
                .orElseGet(() -> PlayerStats.builder()
                        .userId(user.getId())
                        .user(user)
                        .totalScore(0L)
                        .totalWins(0)
                        .totalRooms(0)
                        .build());

        stats.setTotalScore(stats.getTotalScore() + score);
        stats.setTotalRooms(stats.getTotalRooms() + 1);
        if (isWinner) {
            stats.setTotalWins(stats.getTotalWins() + 1);
        }

        playerStatsRepository.save(stats);
        log.info("Updated stats for user {}: score +{}, rooms +1, win {}", user.getId(), score, isWinner);
    }

    private void updatePlayerCategoryStats(User user, Category category, int score) {
        PlayerCategoryStatsId statsId = PlayerCategoryStatsId.builder()
                .userId(user.getId())
                .categoryId(category.getId())
                .build();

        PlayerCategoryStats catStats = playerCategoryStatsRepository.findById(statsId)
                .orElseGet(() -> PlayerCategoryStats.builder()
                        .id(statsId)
                        .user(user)
                        .category(category)
                        .totalScore(0L)
                        .totalGames(0)
                        .build());

        catStats.setTotalScore(catStats.getTotalScore() + score);
        catStats.setTotalGames(catStats.getTotalGames() + 1);

        playerCategoryStatsRepository.save(catStats);
        log.info("Updated category stats for user {} in category {}: score +{}, games +1",
                user.getId(), category.getSlug(), score);
    }
}
