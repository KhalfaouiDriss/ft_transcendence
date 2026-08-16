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

import com.quizgame.backend.auth.security.CookieUtils;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * Authentication endpoints: register, verify email, login, refresh, logout,
 * resend verification.
 * Authentication tokens are stored in secure HttpOnly cookies.
 * All responses use the ApiResponse envelope.
 */
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Register, verify email, login, refresh, logout — HttpOnly cookie authentication")
public class AuthController {

	private final AuthService authService;
	private final CookieUtils cookieUtils;

	public AuthController(AuthService authService, CookieUtils cookieUtils) {
		this.authService = authService;
		this.cookieUtils = cookieUtils;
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

	@Operation(summary = "Verify email address", description = "Submits the 6-digit code received via email. Sets authentication tokens in HttpOnly cookies.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Email verified, tokens set in HttpOnly cookies"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid or expired verification code", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/verify-email")
	public ResponseEntity<ApiResponse<String>> verifyEmail(
			@Valid @RequestBody VerifyEmailRequest request,
			HttpServletResponse response) {

		TokenResponse tokens = authService.verifyEmail(request.getEmail(), request.getCode());
		cookieUtils.addTokenCookies(response, tokens.getAccessToken(), tokens.getRefreshToken());
		return ResponseEntity.ok(ApiResponse.success("Email verified successfully."));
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

	@Operation(summary = "Login with email and password", description = "Authenticates a user and sets authentication tokens in HttpOnly cookies if 2FA is not required.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Login successful or 2FA required", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid credentials", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "Email not verified", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/login")
	public ResponseEntity<ApiResponse<LoginResponse>> login(
			@Valid @RequestBody LoginRequest request,
			HttpServletResponse response) {
		LoginResponse loginResponse = authService.login(request);
		if (!loginResponse.isRequires2fa())
			cookieUtils.addTokenCookies(response, loginResponse.getAccessToken(), loginResponse.getRefreshToken());
		return ResponseEntity.ok(ApiResponse.success(loginResponse));
	}

	@Operation(summary = "Verify 2FA TOTP code during login", description = "Submits the 6-digit TOTP code and pre-auth token to complete login when 2FA is enabled.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "2FA verified, tokens set in HttpOnly cookies"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid 2FA code or pre-auth token", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/login/verify")
	public ResponseEntity<ApiResponse<String>> verifyLogin(
			@Valid @RequestBody LoginVerifyRequest request,
			HttpServletResponse response) {
		TokenResponse tokens = authService.verify2faLogin(request);
		cookieUtils.addTokenCookies(response, tokens.getAccessToken(), tokens.getRefreshToken());
		return ResponseEntity.ok(ApiResponse.success("2FA verification successful."));
	}

	@Operation(summary = "Refresh authentication tokens", description = "Reads the HttpOnly refresh token cookie and issues new tokens in HttpOnly cookies.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Token refreshed successfully"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid or missing refresh token", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/refresh")
	public ResponseEntity<ApiResponse<String>> refresh(
			HttpServletRequest request,
			HttpServletResponse response) {

		String refreshToken = CookieUtils.getCookieValue(request, CookieUtils.REFRESH_TOKEN_COOKIE_NAME)
				.orElseThrow(() -> new BadCredentialsException("Refresh token cookie is missing"));

		TokenResponse tokens = authService.refreshTokens(refreshToken);
		cookieUtils.addTokenCookies(response, tokens.getAccessToken(), tokens.getRefreshToken());
		return ResponseEntity.ok(ApiResponse.success("Token refreshed successfully."));
	}

	@Operation(summary = "Restore the current authentication session", description = "Returns whether a valid cookie session exists, refreshing it when possible. Logged-out and expired sessions return HTTP 200 with false.")
	@SecurityRequirements
	@PostMapping("/session")
	public ResponseEntity<ApiResponse<Boolean>> session(
			@AuthenticationPrincipal UserDetails userDetails,
			HttpServletRequest request,
			HttpServletResponse response) {
		if (userDetails != null)
			return ResponseEntity.ok(ApiResponse.success(true));

		String refreshToken = CookieUtils.getCookieValue(request, CookieUtils.REFRESH_TOKEN_COOKIE_NAME)
				.orElse(null);
		if (refreshToken == null || refreshToken.isBlank())
			return ResponseEntity.ok(ApiResponse.success(false));
		try {
			TokenResponse tokens = authService.refreshTokens(refreshToken);
			cookieUtils.addTokenCookies(response, tokens.getAccessToken(), tokens.getRefreshToken());
			return ResponseEntity.ok(ApiResponse.success(true));
		} catch (BadCredentialsException exception) {
			cookieUtils.clearTokenCookies(response);
			return ResponseEntity.ok(ApiResponse.success(false));
		}
	}

	@Operation(summary = "Logout user", description = "Revokes the refresh token and clears HttpOnly authentication cookies.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Logout successful")
	})
	@SecurityRequirements
	@PostMapping("/logout")
	public ResponseEntity<ApiResponse<String>> logout(
			HttpServletRequest request,
			HttpServletResponse response,
			@RequestBody(required = false) LogoutRequest body,
			org.springframework.security.core.Authentication authentication) {

		String rawRefreshToken = CookieUtils.getCookieValue(request, CookieUtils.REFRESH_TOKEN_COOKIE_NAME)
				.orElseGet(() -> body != null ? body.getRefreshToken() : null);

		if (rawRefreshToken != null && !rawRefreshToken.isBlank())
			authService.logout(rawRefreshToken);
		if (authentication != null && authentication.isAuthenticated()) {
			Object principal = authentication.getPrincipal();
			if (principal instanceof org.springframework.security.core.userdetails.UserDetails userDetails) {
				try {
					java.util.UUID userId = java.util.UUID.fromString(userDetails.getUsername());
					authService.logoutUser(userId);
				} catch (IllegalArgumentException ignored) {
				}
			}
		}
		org.springframework.security.core.context.SecurityContextHolder.clearContext();
		cookieUtils.clearTokenCookies(response);
		return ResponseEntity.ok(ApiResponse.success("Logout successful."));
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
		return ResponseEntity
				.ok(ApiResponse.success("If an account with that email exists, a reset code has been sent."));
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
		return ResponseEntity.ok(ApiResponse
				.success("Password has been reset successfully. You can now log in with your new password."));
	}
}