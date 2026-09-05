package com.quizgame.backend.user.service;

import com.quizgame.backend.auth.security.SessionInvalidationService;
import com.quizgame.backend.auth.service.AuthMailEvent;
import com.quizgame.backend.auth.service.AuthService;
import com.quizgame.backend.auth.service.IdentityNormalizer;
import com.quizgame.backend.auth.service.PasswordHashingService;
import com.quizgame.backend.common.exception.DuplicateResourceException;
import com.quizgame.backend.common.exception.ResourceNotFoundException;
import com.quizgame.backend.user.dto.ChangePasswordRequest;
import com.quizgame.backend.user.dto.UpdateProfileRequest;
import com.quizgame.backend.user.dto.UserProfileDto;
import com.quizgame.backend.leaderboard.entity.PlayerStats;
import com.quizgame.backend.leaderboard.repository.PlayerStatsRepository;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Slf4j
public class UserService {


	private final UserRepository userRepository;
	private final PlayerStatsRepository playerStatsRepository;
	private final PasswordHashingService passwordHashingService;
	private final AuthService authService;
	private final ApplicationEventPublisher eventPublisher;
	private final SessionInvalidationService sessionInvalidationService;

	public UserService(UserRepository userRepository,
					   PlayerStatsRepository playerStatsRepository,
					   PasswordHashingService passwordHashingService,
					   AuthService authService,
					   ApplicationEventPublisher eventPublisher,
					   SessionInvalidationService sessionInvalidationService) {
		this.userRepository = userRepository;
		this.playerStatsRepository = playerStatsRepository;
		this.passwordHashingService = passwordHashingService;
		this.authService = authService;
		this.eventPublisher = eventPublisher;
		this.sessionInvalidationService = sessionInvalidationService;
	}

	@Transactional(readOnly = true)
	public UserProfileDto getProfile(UUID userId) {
		User user = findUser(userId);
		return toDto(user);
	}

	@Transactional
	public UserProfileDto updateProfile(UUID userId, UpdateProfileRequest request) {
		User user = findUser(userId);
		boolean emailChanged = false;

		String nickname = IdentityNormalizer.normalizeText(request.getNickname());
		String email = IdentityNormalizer.normalizeEmail(request.getEmail());

		if ("FORTY_TWO".equalsIgnoreCase(user.getOauthProvider()))
			throw new IllegalArgumentException("42 Intra accounts are not permitted to change their profile details (nickname, email, or avatar).");

		if (nickname != null && !nickname.equals(user.getNickname())) {
			if (userRepository.findByNicknameIgnoreCase(nickname)
					.filter(other -> !other.getId().equals(userId)).isPresent())
				throw new DuplicateResourceException("Nickname is already taken");
			user.setNickname(nickname);
		}
		if (email != null && !email.equals(user.getEmail())) {
			if (userRepository.existsByEmail(email))
				throw new DuplicateResourceException("Email is already in use");
			user.setEmail(email);
			user.setEmailVerified(false);
			emailChanged = true;
		}
		if (request.getAvatarUrl() != null)
			user.setAvatarUrl(request.getAvatarUrl());

		user = userRepository.saveAndFlush(user);
		if (emailChanged) {
			authService.issueVerificationForUser(userId);
			sessionInvalidationService.invalidateUserSessions(userId);
		}
		log.info("Profile updated for user {}", user.getId());
		return toDto(user);
	}

	@Transactional
	public void changePassword(UUID userId, ChangePasswordRequest request) {
		User user = findUser(userId);

		if (user.getPasswordHash() == null || "FORTY_TWO".equalsIgnoreCase(user.getOauthProvider()))
			throw new IllegalArgumentException("OAuth accounts (42 Intra) do not have a local password to change.");
		if (!passwordHashingService.matches(request.getCurrentPassword(), user.getPasswordHash()))
			throw new IllegalArgumentException("Current password is incorrect.");
		if (passwordHashingService.matches(request.getNewPassword(), user.getPasswordHash()) ||
				request.getCurrentPassword().equals(request.getNewPassword()))
			throw new IllegalArgumentException("New password cannot be the same as current password.");
		user.setPasswordHash(passwordHashingService.hash(request.getNewPassword()));
		userRepository.saveAndFlush(user);
		sessionInvalidationService.invalidateUserSessions(userId);
		log.info("Password changed and active sessions invalidated for user {}", userId);
		eventPublisher.publishEvent(AuthMailEvent.passwordChanged(user.getEmail(), user.getFirstName()));
	}

	@Transactional
	public void softDelete(UUID userId) {
		User user = findUser(userId);
		user.setIsDeleted(true);
		userRepository.save(user);
		sessionInvalidationService.invalidateUserSessions(userId);
		log.info("User {} soft-deleted", userId);
	}

	private User findUser(UUID userId) {
		return userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
	}

	private UserProfileDto toDto(User user) {
		PlayerStats stats = playerStatsRepository.findById(user.getId()).orElse(null);
		long score = stats != null ? stats.getTotalScore() : 0L;
		int rooms = stats != null ? stats.getTotalRooms() : 0;
		long globalRank = playerStatsRepository.countOrdinalRank(score, rooms, user.getCreatedAt(), user.getId()) + 1;

		return UserProfileDto.builder()
				.id(user.getId())
				.firstName(user.getFirstName())
				.lastName(user.getLastName())
				.nickname(user.getNickname())
				.email(user.getEmail())
				.avatarUrl(user.getAvatarUrl())
				.oauthProvider(user.getOauthProvider())
				.is2faEnabled(user.getIs2faEnabled())
				.emailVerified(user.getEmailVerified())
				.score(score)
				.globalRank(globalRank)
				.createdAt(user.getCreatedAt())
				.build();
	}
}
