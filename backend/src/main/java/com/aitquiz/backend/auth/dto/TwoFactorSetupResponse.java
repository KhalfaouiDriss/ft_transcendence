package com.aitquiz.backend.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class TwoFactorSetupResponse {

	private final String secret;
	private final String qrCodeUri;
}
