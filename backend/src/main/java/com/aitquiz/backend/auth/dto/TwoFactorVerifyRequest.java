package com.aitquiz.backend.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TwoFactorVerifyRequest {

	@NotBlank(message = "TOTP code is required")
	@Pattern(regexp = "\\d{6}", message = "TOTP code must be exactly 6 digits")
	private String code;
}
