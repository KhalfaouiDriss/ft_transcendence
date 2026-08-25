package com.quizgame.backend.auth.repository;

import com.quizgame.backend.auth.entity.PasswordResetToken;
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
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<PasswordResetToken> findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(UUID userId);

	@Modifying
	@Query("UPDATE PasswordResetToken token SET token.used = true " +
			"WHERE token.user.id = :userId AND token.used = false")
	void invalidateActiveTokens(@Param("userId") UUID userId);
}
