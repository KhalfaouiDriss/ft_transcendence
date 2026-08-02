package com.quizgame.backend.auth.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class LoginResponse {
	private boolean requires2fa;
	private String preAuthToken;
	private String accessToken;
	private String refreshToken;
	private String tokenType;
	private Long expiresIn;

	public static LoginResponse requires2fa(String preAuthToken) {
		return LoginResponse.builder()
				.requires2fa(true)
				.preAuthToken(preAuthToken)
				.build();
	}

	public static LoginResponse success(TokenResponse tokenResponse) {
		return LoginResponse.builder()
				.requires2fa(false)
				.accessToken(tokenResponse.getAccessToken())
				.refreshToken(tokenResponse.getRefreshToken())
				.tokenType(tokenResponse.getTokenType())
				.expiresIn(tokenResponse.getExpiresIn())
				.build();
	}
}
