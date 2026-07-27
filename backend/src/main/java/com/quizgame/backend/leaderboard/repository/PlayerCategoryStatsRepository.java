package com.quizgame.backend.leaderboard.repository;

import com.quizgame.backend.leaderboard.entity.PlayerCategoryStats;
import com.quizgame.backend.leaderboard.entity.PlayerCategoryStatsId;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PlayerCategoryStatsRepository extends JpaRepository<PlayerCategoryStats, PlayerCategoryStatsId> {

    @EntityGraph(attributePaths = {"category"})
    List<PlayerCategoryStats> findByIdUserId(UUID userId);

    @Query(value = "SELECT pcs FROM PlayerCategoryStats pcs JOIN FETCH pcs.user u JOIN FETCH pcs.category c " +
           "WHERE pcs.id.categoryId = :categoryId " +
           "AND (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY pcs.totalScore DESC, pcs.totalGames ASC",
           countQuery = "SELECT COUNT(pcs) FROM PlayerCategoryStats pcs JOIN pcs.user u " +
                        "WHERE pcs.id.categoryId = :categoryId " +
                        "AND (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<PlayerCategoryStats> findByCategoryLeaderboardByScore(@Param("categoryId") Long categoryId, @Param("search") String search, Pageable pageable);

    @Query(value = "SELECT pcs FROM PlayerCategoryStats pcs JOIN FETCH pcs.user u JOIN FETCH pcs.category c " +
           "WHERE pcs.id.categoryId = :categoryId " +
           "AND (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY pcs.totalGames DESC, pcs.totalScore DESC",
           countQuery = "SELECT COUNT(pcs) FROM PlayerCategoryStats pcs JOIN pcs.user u " +
                        "WHERE pcs.id.categoryId = :categoryId " +
                        "AND (:search IS NULL OR :search = '' OR LOWER(u.nickname) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<PlayerCategoryStats> findByCategoryLeaderboardByGames(@Param("categoryId") Long categoryId, @Param("search") String search, Pageable pageable);
}


