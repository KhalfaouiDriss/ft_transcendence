package com.quizgame.backend.auth.repository;

import com.quizgame.backend.auth.entity.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {

	Optional<PasswordResetToken> findByUserIdAndCodeAndUsedFalse(UUID userId, String code);

	void deleteByUserId(UUID userId);
}
