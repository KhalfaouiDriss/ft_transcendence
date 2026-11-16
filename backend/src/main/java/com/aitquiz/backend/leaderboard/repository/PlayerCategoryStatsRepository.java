package com.aitquiz.backend.leaderboard.repository;

import com.aitquiz.backend.leaderboard.entity.PlayerCategoryStats;
import com.aitquiz.backend.leaderboard.entity.PlayerCategoryStatsId;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PlayerCategoryStatsRepository extends JpaRepository<PlayerCategoryStats, PlayerCategoryStatsId> {

    @EntityGraph(attributePaths = {"category"})
    List<PlayerCategoryStats> findByIdUserId(UUID userId);

    @EntityGraph(attributePaths = {"user", "category"})
    List<PlayerCategoryStats> findByIdCategoryId(Long categoryId);
}
