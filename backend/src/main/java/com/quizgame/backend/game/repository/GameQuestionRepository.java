package com.quizgame.backend.game.repository;

import com.quizgame.backend.game.entity.GameQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface GameQuestionRepository extends JpaRepository<GameQuestion, UUID> {
    List<GameQuestion> findByGameIdOrderByOrderIndexAsc(UUID gameId);
    Optional<GameQuestion> findByGameIdAndOrderIndex(UUID gameId, Integer orderIndex);

    /**
     * Eagerly fetches GameQuestions with their Question and Answers in a single query.
     * Required by GameOrchestrator methods that run on scheduler threads without a Hibernate session.
     */
    @Query("SELECT gq FROM GameQuestion gq " +
           "JOIN FETCH gq.question q " +
           "LEFT JOIN FETCH q.answers " +
           "WHERE gq.game.id = :gameId " +
           "ORDER BY gq.orderIndex ASC")
    List<GameQuestion> findByGameIdWithQuestionsAndAnswers(@Param("gameId") UUID gameId);
}
