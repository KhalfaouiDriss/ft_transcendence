package com.aitquiz.backend.game.repository;

import com.aitquiz.backend.game.entity.GameAnswer;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface GameAnswerRepository extends JpaRepository<GameAnswer, UUID> {
	Optional<GameAnswer> findByGameQuestionIdAndUserId(UUID gameQuestionId, UUID userId);

	@EntityGraph(attributePaths = {"user", "gameQuestion"})
	List<GameAnswer> findAllByGameQuestion_Game_Id(UUID gameId);

	List<GameAnswer> findAllByGameQuestion_Game_IdAndUser_Id(UUID gameId, UUID userId);

	@EntityGraph(attributePaths = {
			"gameQuestion",
			"gameQuestion.game",
			"gameQuestion.question",
			"gameQuestion.question.category"
	})
	List<GameAnswer> findAllByUser_IdOrderByAnsweredAtAsc(UUID userId);

	List<GameAnswer> findAllByUser_IdAndGameQuestion_Question_Category_Id(UUID userId, Long categoryId);

	default List<GameAnswer> findByGameId(UUID gameId) {
		return findAllByGameQuestion_Game_Id(gameId);
	}

	default List<GameAnswer> findByGameIdAndUserId(UUID gameId, UUID userId) {
		return findAllByGameQuestion_Game_IdAndUser_Id(gameId, userId);
	}

	default List<GameAnswer> findByUserIdOrderByAnsweredAtAsc(UUID userId) {
		return findAllByUser_IdOrderByAnsweredAtAsc(userId);
	}

	default List<GameAnswer> findByUserIdAndCategoryId(UUID userId, Long categoryId) {
		return findAllByUser_IdAndGameQuestion_Question_Category_Id(userId, categoryId);
	}
}
