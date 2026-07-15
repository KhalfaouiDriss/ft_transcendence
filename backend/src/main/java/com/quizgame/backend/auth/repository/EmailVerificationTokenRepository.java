package com.quizgame.backend.auth.repository;

import com.quizgame.backend.auth.entity.EmailVerificationToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, UUID> {

	Optional<EmailVerificationToken> findByUserIdAndCodeAndUsedFalse(UUID userId, String code);

	void deleteByUserId(UUID userId);
}
