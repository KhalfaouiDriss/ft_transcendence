package com.quizgame.backend.auth.controller;

import com.quizgame.backend.auth.dto.TwoFactorSetupResponse;
import com.quizgame.backend.auth.dto.TwoFactorVerifyRequest;
import com.quizgame.backend.auth.security.AuthRateLimiter;
import com.quizgame.backend.auth.service.TwoFactorService;
import com.quizgame.backend.common.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth/2fa")
@Tag(name = "Two-Factor Authentication", description = "Setup, verify, and disable TOTP-based 2FA — requires an authenticated session")
public class TwoFactorController {

	private final TwoFactorService twoFactorService;
	private final AuthRateLimiter authRateLimiter;

	public TwoFactorController(TwoFactorService twoFactorService, AuthRateLimiter authRateLimiter) {
		this.twoFactorService = twoFactorService;
		this.authRateLimiter = authRateLimiter;
	}

	@Operation(summary = "Setup 2FA", description = "Generates a TOTP secret and returns a QR code URI for the authenticator app.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "2FA setup initiated"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "2FA already enabled", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@PostMapping("/setup")
	public ResponseEntity<ApiResponse<TwoFactorSetupResponse>> setup(
			@AuthenticationPrincipal UserDetails userDetails) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		TwoFactorService.TwoFactorSetupResponse result = twoFactorService.setup(userId);

		TwoFactorSetupResponse dto = new TwoFactorSetupResponse(result.secret(), result.qrCodeUri());
		return ResponseEntity.ok(ApiResponse.success(dto));
	}

	@Operation(summary = "Verify and activate 2FA", description = "Submits a TOTP code to confirm setup. 2FA is activated on success.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "2FA activated"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid TOTP code", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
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

	@Operation(summary = "Disable 2FA", description = "Disables 2FA after confirming with a valid TOTP code.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "2FA disabled"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid TOTP code", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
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
