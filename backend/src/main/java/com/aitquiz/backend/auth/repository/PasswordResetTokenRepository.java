package com.aitquiz.backend.auth.repository;

import com.aitquiz.backend.auth.entity.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<PasswordResetToken> findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(UUID userId);

	List<PasswordResetToken> findAllByUser_IdAndUsedFalse(UUID userId);

	default void invalidateActiveTokens(UUID userId) {
		List<PasswordResetToken> tokens = findAllByUser_IdAndUsedFalse(userId);
		tokens.forEach(token -> token.setUsed(true));
		if (!tokens.isEmpty())
			saveAllAndFlush(tokens);
	}
}
