package com.quizgame.backend.leaderboard.repository;

import com.quizgame.backend.leaderboard.entity.PlayerStats;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface PlayerStatsRepository extends JpaRepository<PlayerStats, UUID> {

    @EntityGraph(attributePaths = {"user"})
    Page<PlayerStats> findAllByOrderByTotalScoreDesc(Pageable pageable);

    Long countByTotalScoreGreaterThan(Long score);
}
