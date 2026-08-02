package com.quizgame.backend.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LoginVerifyRequest {

	@NotBlank(message = "Pre-auth token is required")
	private String preAuthToken;

	@NotNull(message = "TOTP code is required")
	private Integer code;
}
