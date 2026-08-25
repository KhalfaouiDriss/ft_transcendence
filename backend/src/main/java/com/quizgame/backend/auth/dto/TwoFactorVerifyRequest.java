package com.quizgame.backend.auth.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TwoFactorVerifyRequest {

	@NotNull(message = "TOTP code is required")
	@Min(value = 0, message = "TOTP code must be between 000000 and 999999")
	@Max(value = 999999, message = "TOTP code must be between 000000 and 999999")
	private Integer code;
}
