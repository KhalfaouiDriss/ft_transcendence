package com.quizgame.backend.leaderboard.repository;

import com.quizgame.backend.leaderboard.entity.PlayerStats;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.UUID;

@Repository
public interface PlayerStatsRepository extends JpaRepository<PlayerStats, UUID> {

    @EntityGraph(attributePaths = {"user"})
    Page<PlayerStats> findAllByOrderByTotalScoreDesc(Pageable pageable);

    /**
     * Counts how many users rank strictly above the given (score, rooms, createdAt) tuple.
     * Uses a LEFT JOIN from users → player_stats so that users who have never played
     * (no PlayerStats row) are treated as score=0, rooms=0 and ranked by createdAt.
     *
     * Ordinal ranking tiebreakers (in order):
     *   1. Higher total_score wins
     *   2. Fewer total_rooms wins (more efficient player)
     *   3. Earlier created_at wins (first-come advantage)
     */
    @Query(value =
            "SELECT COUNT(*) FROM users u " +
            "LEFT JOIN player_stats ps ON ps.user_id = u.id " +
            "WHERE u.is_deleted = false " +
            "AND (" +
            "  COALESCE(ps.total_score, 0) > :score " +
            "  OR (COALESCE(ps.total_score, 0) = :score AND COALESCE(ps.total_rooms, 0) < :rooms) " +
            "  OR (COALESCE(ps.total_score, 0) = :score AND COALESCE(ps.total_rooms, 0) = :rooms AND u.created_at < :createdAt)" +
            ") AND CAST(u.id AS varchar) != CAST(:userId AS varchar)",
            nativeQuery = true)
    long countOrdinalRank(@Param("score") long score,
                          @Param("rooms") int rooms,
                          @Param("createdAt") LocalDateTime createdAt,
                          @Param("userId") java.util.UUID userId);

    @Query(value = "SELECT u FROM User u LEFT JOIN FETCH u.playerStats ps " +
           "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY COALESCE(ps.totalScore, 0) DESC, COALESCE(ps.totalRooms, 0) ASC, u.createdAt ASC",
           countQuery = "SELECT COUNT(u) FROM User u " +
                        "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<com.quizgame.backend.user.entity.User> findGlobalLeaderboardUsersByScore(@Param("search") String search, Pageable pageable);

    @Query(value = "SELECT u FROM User u LEFT JOIN FETCH u.playerStats ps " +
           "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY COALESCE(ps.totalRooms, 0) DESC, COALESCE(ps.totalScore, 0) DESC, u.createdAt ASC",
           countQuery = "SELECT COUNT(u) FROM User u " +
                        "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<com.quizgame.backend.user.entity.User> findGlobalLeaderboardUsersByGames(@Param("search") String search, Pageable pageable);

    @Query(value = "SELECT u FROM User u LEFT JOIN FETCH u.playerStats ps " +
           "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY (CASE WHEN ps.totalRooms IS NOT NULL AND ps.totalRooms > 0 THEN (CAST(ps.totalWins AS double) / ps.totalRooms) ELSE 0.0 END) DESC, COALESCE(ps.totalScore, 0) DESC, u.createdAt ASC",
           countQuery = "SELECT COUNT(u) FROM User u " +
                        "WHERE (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<com.quizgame.backend.user.entity.User> findGlobalLeaderboardUsersByAccuracy(@Param("search") String search, Pageable pageable);
}

