package com.quizgame.backend.game.repository;

import com.quizgame.backend.game.entity.GameAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface GameAnswerRepository extends JpaRepository<GameAnswer, UUID> {
    Optional<GameAnswer> findByGameQuestionIdAndUserId(UUID gameQuestionId, UUID userId);
    List<GameAnswer> findByGameQuestionId(UUID gameQuestionId);
    
    @Query("SELECT ga FROM GameAnswer ga JOIN FETCH ga.user JOIN ga.gameQuestion gq WHERE gq.game.id = :gameId")
    List<GameAnswer> findByGameId(@Param("gameId") UUID gameId);

    @Query("SELECT ga FROM GameAnswer ga JOIN ga.gameQuestion gq WHERE gq.game.id = :gameId AND ga.user.id = :userId")
    List<GameAnswer> findByGameIdAndUserId(@Param("gameId") UUID gameId, @Param("userId") UUID userId);

    @Query("SELECT ga FROM GameAnswer ga " +
           "JOIN FETCH ga.gameQuestion gq " +
           "JOIN FETCH gq.game " +
           "JOIN FETCH gq.question q " +
           "LEFT JOIN FETCH q.category " +
           "WHERE ga.user.id = :userId " +
           "ORDER BY ga.answeredAt ASC")
    List<GameAnswer> findByUserIdOrderByAnsweredAtAsc(@Param("userId") UUID userId);

    @Query("SELECT ga FROM GameAnswer ga JOIN ga.gameQuestion gq JOIN gq.question q WHERE ga.user.id = :userId AND q.category.id = :categoryId")
    List<GameAnswer> findByUserIdAndCategoryId(@Param("userId") UUID userId, @Param("categoryId") Long categoryId);
}
