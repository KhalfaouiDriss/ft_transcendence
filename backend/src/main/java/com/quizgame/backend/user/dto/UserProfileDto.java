package com.quizgame.backend.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Builder
@AllArgsConstructor
public class UserProfileDto {

	private final UUID id;
	private final String firstName;
	private final String lastName;
	private final String nickname;
	private final String email;
	private final String avatarUrl;
	private final String oauthProvider;
	private final boolean is2faEnabled;
	private final boolean emailVerified;
	private final LocalDateTime createdAt;
}
