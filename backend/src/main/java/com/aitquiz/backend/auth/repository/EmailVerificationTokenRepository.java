package com.aitquiz.backend.auth.repository;

import com.aitquiz.backend.auth.entity.EmailVerificationToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, UUID> {

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<EmailVerificationToken> findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(UUID userId);

	List<EmailVerificationToken> findAllByUser_IdAndUsedFalse(UUID userId);

	default void invalidateActiveTokens(UUID userId) {
		List<EmailVerificationToken> tokens = findAllByUser_IdAndUsedFalse(userId);
		tokens.forEach(token -> token.setUsed(true));
		if (!tokens.isEmpty())
			saveAllAndFlush(tokens);
	}
}
