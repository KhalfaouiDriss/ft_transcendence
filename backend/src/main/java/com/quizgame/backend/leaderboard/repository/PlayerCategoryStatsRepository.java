package com.quizgame.backend.leaderboard.repository;

import com.quizgame.backend.leaderboard.entity.PlayerCategoryStats;
import com.quizgame.backend.leaderboard.entity.PlayerCategoryStatsId;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PlayerCategoryStatsRepository extends JpaRepository<PlayerCategoryStats, PlayerCategoryStatsId> {

    @EntityGraph(attributePaths = {"category"})
    List<PlayerCategoryStats> findByIdUserId(UUID userId);
}
