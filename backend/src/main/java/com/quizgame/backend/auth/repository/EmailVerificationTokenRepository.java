package com.quizgame.backend.auth.repository;

import com.quizgame.backend.auth.entity.EmailVerificationToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, UUID> {

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<EmailVerificationToken> findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(UUID userId);

	@Modifying
	@Query("UPDATE EmailVerificationToken token SET token.used = true " +
			"WHERE token.user.id = :userId AND token.used = false")
	void invalidateActiveTokens(@Param("userId") UUID userId);
}
