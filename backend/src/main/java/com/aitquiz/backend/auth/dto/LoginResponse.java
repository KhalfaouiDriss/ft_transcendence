package com.aitquiz.backend.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class LoginResponse {
	private boolean requires2fa;

	public static LoginResponse requires2fa() {
		return LoginResponse.builder()
				.requires2fa(true)
				.build();
	}

	public static LoginResponse success() {
		return LoginResponse.builder()
				.requires2fa(false)
				.build();
	}
}
