package com.aitquiz.backend.user.repository;

import com.aitquiz.backend.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
	Optional<User> findByEmail(String email);
	Optional<User> findByNicknameIgnoreCase(String nickname);
	Optional<User> findByOauthProviderAndOauthId(String oauthProvider, String oauthId);
	boolean existsByEmail(String email);
	boolean existsByNicknameIgnoreCase(String nickname);

	List<User> findAllByEmailVerifiedFalseAndCreatedAtBefore(LocalDateTime cutoff);

	default int deleteStaleUnverifiedRegistrations(LocalDateTime cutoff) {
		List<User> staleUsers = findAllByEmailVerifiedFalseAndCreatedAtBefore(cutoff);
		deleteAll(staleUsers);
		return staleUsers.size();
	}

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<User> findWithLockByEmail(String email);
}
