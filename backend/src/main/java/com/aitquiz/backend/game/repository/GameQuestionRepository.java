package com.aitquiz.backend.game.repository;

import com.aitquiz.backend.game.entity.GameQuestion;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface GameQuestionRepository extends JpaRepository<GameQuestion, UUID> {
	@EntityGraph(attributePaths = {"question", "question.answers"})
	List<GameQuestion> findByGameIdOrderByOrderIndexAsc(UUID gameId);

	default List<String> findQuestionContentsByGameId(UUID gameId) {
		return findByGameIdOrderByOrderIndexAsc(gameId).stream()
				.map(gameQuestion -> gameQuestion.getQuestion().getContent())
				.toList();
	}

	default List<GameQuestion> findByGameIdWithQuestionsAndAnswers(UUID gameId) {
		return findByGameIdOrderByOrderIndexAsc(gameId);
	}
}
