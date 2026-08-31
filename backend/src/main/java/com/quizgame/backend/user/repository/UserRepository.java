package com.quizgame.backend.user.repository;

import com.quizgame.backend.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    Optional<User> findByNicknameIgnoreCase(String nickname);
    Optional<User> findByOauthProviderAndOauthId(String oauthProvider, String oauthId);
    boolean existsByEmail(String email);
    boolean existsByNicknameIgnoreCase(String nickname);

    @Modifying
    @Query("DELETE FROM User user WHERE user.emailVerified = false "
            + "AND user.hasVerifiedEmail = false "
            + "AND user.isDeleted = false "
            + "AND user.createdAt < :cutoff")
    int deleteStaleUnverifiedRegistrations(@Param("cutoff") LocalDateTime cutoff);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<User> findWithLockByEmail(String email);
}
