package com.quizgame.backend.leaderboard.repository;

import com.quizgame.backend.leaderboard.entity.PlayerCategoryStats;
import com.quizgame.backend.leaderboard.entity.PlayerCategoryStatsId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PlayerCategoryStatsRepository extends JpaRepository<PlayerCategoryStats, PlayerCategoryStatsId> {
}
