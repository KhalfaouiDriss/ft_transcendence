package com.aitquiz.backend.game.repository;

import com.aitquiz.backend.game.entity.Game;
import com.aitquiz.backend.game.entity.GameStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;

@Repository
public interface GameRepository extends JpaRepository<Game, UUID> {

	@EntityGraph(attributePaths = "room")
	Optional<Game> findByRoom_Code(String code);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<Game> findForCompletionByRoom_Code(String code);

	List<Game> findAllByOrderByStartedAtDesc();

	long countDistinctByRoom_Participants_User_IdAndStatus(UUID userId, GameStatus status);

	default Optional<Game> findByRoomCode(String code) {
		return findByRoom_Code(code);
	}

	default Optional<Game> findByRoomCodeForCompletion(String code) {
		return findForCompletionByRoom_Code(code);
	}

	default List<Game> findRecentFinishedGamesByUserId(UUID userId, Pageable pageable) {
		return findAllByOrderByStartedAtDesc().stream()
				.filter(game -> includesUser(game, userId))
				.skip(pageable.getOffset())
				.limit(pageable.getPageSize())
				.toList();
	}

	default long countGamesByUserIdAndStatus(UUID userId, GameStatus status) {
		return countDistinctByRoom_Participants_User_IdAndStatus(userId, status);
	}

	private static boolean includesUser(Game game, UUID userId) {
		boolean roomParticipant = game.getRoom() != null && game.getRoom().getParticipants() != null
				&& game.getRoom().getParticipants().stream()
						.anyMatch(participant -> participant.getUser() != null
								&& userId.equals(participant.getUser().getId()));
		if (roomParticipant)
			return true;
		return game.getGameQuestions() != null && game.getGameQuestions().stream()
				.filter(question -> question.getAnswers() != null)
				.flatMap(question -> question.getAnswers().stream())
				.anyMatch(answer -> answer.getUser() != null && userId.equals(answer.getUser().getId()));
	}

	Optional<Game> findFirstByRoom_CategoryEntity_IdAndRoom_SubcategoryEntity_IdOrderByStartedAtDesc(
			Long categoryId,
			Long subcategoryId);
}
