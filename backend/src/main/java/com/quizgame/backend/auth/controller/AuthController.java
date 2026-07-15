package com.quizgame.backend.auth.controller;

import com.quizgame.backend.auth.dto.*;
import com.quizgame.backend.auth.service.AuthService;
import com.quizgame.backend.common.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Authentication endpoints: register, verify email, login, resend verification.
 * All responses use the ApiResponse envelope.
 */
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Register, verify email, and login — no JWT required")
public class AuthController {

	private final AuthService authService;

	public AuthController(AuthService authService) {
		this.authService = authService;
	}

	@Operation(summary = "Register a new user", description = "Creates a new account and sends a 6-digit verification code to the provided email.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "201", description = "User created, verification email sent"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Validation error", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Email or nickname already taken", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/register")
	public ResponseEntity<ApiResponse<String>> register(
			@Valid @RequestBody RegisterRequest request) {

		authService.register(request);
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(ApiResponse.success("Registration successful. Please check your email for a verification code."));
	}

	@Operation(summary = "Verify email address", description = "Submits the 6-digit code received via email. Returns JWT tokens on success.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Email verified, tokens returned"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid or expired verification code", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/verify-email")
	public ResponseEntity<ApiResponse<TokenResponse>> verifyEmail(
			@Valid @RequestBody VerifyEmailRequest request) {

		TokenResponse tokens = authService.verifyEmail(request.getEmail(), request.getCode());
		return ResponseEntity.ok(ApiResponse.success(tokens));
	}

	@Operation(summary = "Resend verification code", description = "Generates and sends a new 6-digit verification code to the registered email.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "New verification code sent"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "User not found", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/resend-verification")
	public ResponseEntity<ApiResponse<String>> resendVerification(
			@Valid @RequestBody ResendVerificationRequest request) {

		authService.resendVerification(request.getEmail());
		return ResponseEntity.ok(ApiResponse.success("Verification code sent. Please check your email."));
	}

	@Operation(summary = "Login with email and password", description = "Authenticates a user and returns JWT tokens. Email must be verified first.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Login successful", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid credentials", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "Email not verified", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/login")
	public ResponseEntity<ApiResponse<TokenResponse>> login(
			@Valid @RequestBody LoginRequest request) {

		TokenResponse tokens = authService.login(request);
		return ResponseEntity.ok(ApiResponse.success(tokens));
	}

	@Operation(summary = "Request password reset", description = "Sends a 6-digit reset code to the registered email. Always returns 200 to prevent email enumeration.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "If the email exists, a reset code was sent")
	})
	@SecurityRequirements
	@PostMapping("/forgot-password")
	public ResponseEntity<ApiResponse<String>> forgotPassword(
			@Valid @RequestBody ForgotPasswordRequest request) {

		authService.forgotPassword(request.getEmail());
		return ResponseEntity.ok(ApiResponse.success("If an account with that email exists, a reset code has been sent."));
	}

	@Operation(summary = "Reset password with code", description = "Validates the 6-digit code and sets a new password.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Password reset successful"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid or expired reset code", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/reset-password")
	public ResponseEntity<ApiResponse<String>> resetPassword(
			@Valid @RequestBody ResetPasswordRequest request) {

		authService.resetPassword(request.getEmail(), request.getCode(), request.getNewPassword());
		return ResponseEntity.ok(ApiResponse.success("Password has been reset successfully. You can now log in with your new password."));
	}
}
