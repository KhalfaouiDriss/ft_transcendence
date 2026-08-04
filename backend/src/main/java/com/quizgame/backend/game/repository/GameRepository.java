package com.quizgame.backend.game.repository;

import com.quizgame.backend.game.entity.Game;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface GameRepository extends JpaRepository<Game, UUID> {

    @Query("SELECT g FROM Game g JOIN FETCH g.room r WHERE r.code = :code")
    Optional<Game> findByRoomCode(@Param("code") String code);

    Optional<Game> findByRoomId(UUID roomId);

    @Query("SELECT DISTINCT g FROM Game g " +
           "LEFT JOIN g.gameQuestions gq " +
           "LEFT JOIN gq.answers ga " +
           "LEFT JOIN g.room r " +
           "LEFT JOIN r.participants p " +
           "WHERE (ga.user.id = :userId OR p.user.id = :userId) " +
           "ORDER BY g.startedAt DESC")
    List<Game> findRecentFinishedGamesByUserId(@Param("userId") UUID userId, Pageable pageable);
}
