package com.quizgame.backend.game.repository;

import com.quizgame.backend.game.entity.GameQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface GameQuestionRepository extends JpaRepository<GameQuestion, UUID> {
    List<GameQuestion> findByGameIdOrderByOrderIndexAsc(UUID gameId);
    Optional<GameQuestion> findByGameIdAndOrderIndex(UUID gameId, Integer orderIndex);
}
