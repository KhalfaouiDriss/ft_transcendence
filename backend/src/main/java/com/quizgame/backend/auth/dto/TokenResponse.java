package com.quizgame.backend.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

/**
 * Response body returned after successful login or registration.
 * Contains the JWT access token and refresh token.
 */
@Getter
@Builder
@AllArgsConstructor
public class TokenResponse {
	private final String accessToken;
	private final String refreshToken;
	private final String tokenType;
	private final long expiresIn;

	public static TokenResponse of(String accessToken, String refreshToken, long expiresInMs) {
		return TokenResponse.builder()
				.accessToken(accessToken)
				.refreshToken(refreshToken)
				.tokenType("Bearer")
				.expiresIn(expiresInMs / 1000)
				.build();
	}
}
