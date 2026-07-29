package com.quizgame.backend.user.service;

import com.quizgame.backend.common.exception.DuplicateResourceException;
import com.quizgame.backend.common.exception.ResourceNotFoundException;
import com.quizgame.backend.user.dto.UpdateProfileRequest;
import com.quizgame.backend.user.dto.UserProfileDto;
import com.quizgame.backend.leaderboard.entity.PlayerStats;
import com.quizgame.backend.leaderboard.repository.PlayerStatsRepository;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class UserService {

	private static final Logger log = LoggerFactory.getLogger(UserService.class);

	private final UserRepository userRepository;
	private final PlayerStatsRepository playerStatsRepository;

	public UserService(UserRepository userRepository, PlayerStatsRepository playerStatsRepository) {
		this.userRepository = userRepository;
		this.playerStatsRepository = playerStatsRepository;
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
	public void softDelete(UUID userId) {
		User user = findUser(userId);
		user.setIsDeleted(true);
		userRepository.save(user);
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
		long globalRank = playerStatsRepository.countOrdinalRank(score, rooms, user.getCreatedAt()) + 1;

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
