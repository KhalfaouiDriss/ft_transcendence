package com.quizgame.backend.leaderboard.repository;

import com.quizgame.backend.leaderboard.entity.PlayerStats;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface PlayerStatsRepository extends JpaRepository<PlayerStats, UUID> {

    @EntityGraph(attributePaths = {"user"})
    Page<PlayerStats> findAllByOrderByTotalScoreDesc(Pageable pageable);

    Long countByTotalScoreGreaterThan(Long score);

    @Query(value = "SELECT ps FROM PlayerStats ps JOIN FETCH ps.user u " +
           "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY ps.totalScore DESC, ps.totalRooms ASC",
           countQuery = "SELECT COUNT(ps) FROM PlayerStats ps JOIN ps.user u " +
                        "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<PlayerStats> findGlobalLeaderboardByScore(@Param("search") String search, Pageable pageable);

    @Query(value = "SELECT ps FROM PlayerStats ps JOIN FETCH ps.user u " +
           "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY ps.totalRooms DESC, ps.totalScore DESC",
           countQuery = "SELECT COUNT(ps) FROM PlayerStats ps JOIN ps.user u " +
                        "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<PlayerStats> findGlobalLeaderboardByGames(@Param("search") String search, Pageable pageable);

    @Query(value = "SELECT ps FROM PlayerStats ps JOIN FETCH ps.user u " +
           "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY (CASE WHEN ps.totalRooms > 0 THEN (CAST(ps.totalWins AS double) / ps.totalRooms) ELSE 0.0 END) DESC, ps.totalScore DESC",
           countQuery = "SELECT COUNT(ps) FROM PlayerStats ps JOIN ps.user u " +
                        "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<PlayerStats> findGlobalLeaderboardByAccuracy(@Param("search") String search, Pageable pageable);
}

