package com.quizgame.backend.auth.controller;

import com.quizgame.backend.auth.dto.*;
import com.quizgame.backend.auth.security.SessionAuthenticationService;
import com.quizgame.backend.auth.service.AuthService;
import com.quizgame.backend.common.dto.ApiResponse;
import com.quizgame.backend.user.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Register, verify email, login, session, and logout")
public class AuthController {

	private final AuthService authService;
	private final SessionAuthenticationService sessionAuthenticationService;

	public AuthController(AuthService authService, SessionAuthenticationService sessionAuthenticationService) {
		this.authService = authService;
		this.sessionAuthenticationService = sessionAuthenticationService;
	}

	@Operation(summary = "Register a new user", description = "Creates a new account and sends a 6-digit verification code.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "201", description = "User created"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Validation error", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Email or nickname already taken", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/register")
	public ResponseEntity<ApiResponse<String>> register(@Valid @RequestBody RegisterRequest request) {
		authService.register(request);
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(ApiResponse.success("Registration successful. Please check your email for a verification code."));
	}

	@Operation(summary = "Verify email address", description = "Verifies the code and starts an authenticated session.")
	@SecurityRequirements
	@PostMapping("/verify-email")
	public ResponseEntity<ApiResponse<String>> verifyEmail(
			@Valid @RequestBody VerifyEmailRequest request,
			HttpServletRequest httpRequest,
			HttpServletResponse response) {
		User user = authService.verifyEmail(request.getEmail(), request.getCode());
		sessionAuthenticationService.authenticate(user.getId(), httpRequest, response);
		return ResponseEntity.ok(ApiResponse.success("Email verified successfully."));
	}

	@Operation(summary = "Resend verification code")
	@SecurityRequirements
	@PostMapping("/resend-verification")
	public ResponseEntity<ApiResponse<String>> resendVerification(
			@Valid @RequestBody ResendVerificationRequest request) {
		authService.resendVerification(request.getEmail());
		return ResponseEntity.ok(ApiResponse.success("Verification code sent. Please check your email."));
	}

	@Operation(summary = "Login with email and password", description = "Starts a session or marks it as pending 2FA.")
	@SecurityRequirements
	@PostMapping("/login")
	public ResponseEntity<ApiResponse<LoginResponse>> login(
			@Valid @RequestBody LoginRequest request,
			HttpServletRequest httpRequest,
			HttpServletResponse response) {
		AuthService.LoginResult result = authService.login(request);
		if (result.requiresTwoFactor()) {
			sessionAuthenticationService.beginTwoFactor(result.user().getId(), httpRequest, response);
			return ResponseEntity.ok(ApiResponse.success(LoginResponse.requires2fa()));
		}
		sessionAuthenticationService.authenticate(result.user().getId(), httpRequest, response);
		return ResponseEntity.ok(ApiResponse.success(LoginResponse.success()));
	}

	@Operation(summary = "Verify 2FA during login", description = "Completes the pending five-minute 2FA session.")
	@SecurityRequirements
	@PostMapping("/login/verify")
	public ResponseEntity<ApiResponse<String>> verifyLogin(
			@Valid @RequestBody LoginVerifyRequest request,
			HttpServletRequest httpRequest,
			HttpServletResponse response) {
		java.util.UUID userId = sessionAuthenticationService.requirePendingTwoFactorUser(httpRequest);
		User user = authService.verify2faLogin(userId, request);
		sessionAuthenticationService.authenticate(user.getId(), httpRequest, response);
		return ResponseEntity.ok(ApiResponse.success("2FA verification successful."));
	}

	@Operation(summary = "Request password reset", description = "Sends a reset code when the email belongs to a registered account.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Reset code sent"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "No account found for the email", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/forgot-password")
	public ResponseEntity<ApiResponse<String>> forgotPassword(
			@Valid @RequestBody ForgotPasswordRequest request) {
		authService.forgotPassword(request.getEmail());
		return ResponseEntity.ok(
				ApiResponse.success("A reset code has been sent."));
	}

	@Operation(summary = "Reset password with code")
	@SecurityRequirements
	@PostMapping("/reset-password")
	public ResponseEntity<ApiResponse<String>> resetPassword(
			@Valid @RequestBody ResetPasswordRequest request) {
		authService.resetPassword(request.getEmail(), request.getCode(), request.getNewPassword());
		return ResponseEntity.ok(ApiResponse.success(
				"Password has been reset successfully. You can now log in with your new password."));
	}
}
