package com.aitquiz.backend.auth.controller;

import com.aitquiz.backend.auth.dto.TwoFactorSetupResponse;
import com.aitquiz.backend.auth.dto.TwoFactorVerifyRequest;
import com.aitquiz.backend.auth.security.AuthRateLimiter;
import com.aitquiz.backend.auth.service.TwoFactorService;
import com.aitquiz.backend.common.dto.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth/2fa")
public class TwoFactorController {

	private final TwoFactorService twoFactorService;
	private final AuthRateLimiter authRateLimiter;

	public TwoFactorController(TwoFactorService twoFactorService, AuthRateLimiter authRateLimiter) {
		this.twoFactorService = twoFactorService;
		this.authRateLimiter = authRateLimiter;
	}

	@PostMapping("/setup")
	public ResponseEntity<ApiResponse<TwoFactorSetupResponse>> setup(
			@AuthenticationPrincipal UserDetails userDetails) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		TwoFactorService.TwoFactorSetupResponse result = twoFactorService.setup(userId);

		TwoFactorSetupResponse dto = new TwoFactorSetupResponse(result.secret(), result.qrCodeUri());
		return ResponseEntity.ok(ApiResponse.success(dto));
	}

	@PostMapping("/verify")
	public ResponseEntity<ApiResponse<String>> verify(
			@AuthenticationPrincipal UserDetails userDetails,
			HttpServletRequest httpRequest,
			@Valid @RequestBody TwoFactorVerifyRequest request) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		authRateLimiter.checkCodeVerification(userId.toString(), httpRequest.getRemoteAddr());
		twoFactorService.verify(userId, request.getCode());
		return ResponseEntity.ok(ApiResponse.success("2FA has been enabled successfully."));
	}

	@PostMapping("/disable")
	public ResponseEntity<ApiResponse<String>> disable(
			@AuthenticationPrincipal UserDetails userDetails,
			HttpServletRequest httpRequest,
			@Valid @RequestBody TwoFactorVerifyRequest request) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		authRateLimiter.checkCodeVerification(userId.toString(), httpRequest.getRemoteAddr());
		twoFactorService.disable(userId, request.getCode());
		return ResponseEntity.ok(ApiResponse.success("2FA has been disabled."));
	}
}
