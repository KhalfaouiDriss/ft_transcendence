package com.quizgame.backend.leaderboard.repository;

import com.quizgame.backend.leaderboard.entity.PlayerStats;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface PlayerStatsRepository extends JpaRepository<PlayerStats, UUID> {
    Long countByTotalScoreGreaterThan(Long score);
}
