package com.quizgame.backend.user.service;

import com.quizgame.backend.auth.security.SessionInvalidationService;
import com.quizgame.backend.auth.service.EmailService;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Slf4j
public class UserService {


	private final UserRepository userRepository;
	private final PlayerStatsRepository playerStatsRepository;
	private final PasswordEncoder passwordEncoder;
	private final EmailService emailService;
	private final SessionInvalidationService sessionInvalidationService;

	public UserService(UserRepository userRepository,
			PlayerStatsRepository playerStatsRepository,
			PasswordEncoder passwordEncoder,
			EmailService emailService,
			SessionInvalidationService sessionInvalidationService) {
		this.userRepository = userRepository;
		this.playerStatsRepository = playerStatsRepository;
		this.passwordEncoder = passwordEncoder;
		this.emailService = emailService;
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

		if (request.getNickname() != null && !request.getNickname().equals(user.getNickname())) {
			if (userRepository.existsByNickname(request.getNickname()))
				throw new DuplicateResourceException("Nickname is already taken");
			user.setNickname(request.getNickname());
		}
		if (request.getEmail() != null && !request.getEmail().equals(user.getEmail())) {
			if (userRepository.existsByEmail(request.getEmail()))
				throw new DuplicateResourceException("Email is already in use");
			user.setEmail(request.getEmail());
			user.setEmailVerified(false);
		}

		user = userRepository.save(user);
		log.info("Profile updated for user {}", user.getId());
		return toDto(user);
	}

	@Transactional
	public void changePassword(UUID userId, ChangePasswordRequest request) {
		User user = findUser(userId);

		if (user.getPasswordHash() == null)
			throw new IllegalArgumentException("OAuth accounts (42 Intra) do not have a local password to change.");
		if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash()))
			throw new IllegalArgumentException("Current password is incorrect.");
		if (passwordEncoder.matches(request.getNewPassword(), user.getPasswordHash()) ||
				request.getCurrentPassword().equals(request.getNewPassword()))
			throw new IllegalArgumentException("New password cannot be the same as current password.");
		user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
		userRepository.saveAndFlush(user);
		sessionInvalidationService.invalidateUserSessions(userId);
		log.info("Password changed and active sessions invalidated for user {}", userId);
		emailService.sendPasswordChangedAlertEmail(user.getEmail(), user.getFirstName());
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
