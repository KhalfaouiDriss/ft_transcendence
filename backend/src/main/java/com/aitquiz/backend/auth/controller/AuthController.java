package com.aitquiz.backend.auth.controller;

import com.aitquiz.backend.auth.dto.*;
import com.aitquiz.backend.auth.security.SessionAuthenticationService;
import com.aitquiz.backend.auth.security.AuthRateLimiter;
import com.aitquiz.backend.auth.security.SessionPrincipal;
import com.aitquiz.backend.auth.service.AuthService;
import com.aitquiz.backend.auth.service.IdentityNormalizer;
import com.aitquiz.backend.common.dto.ApiResponse;
import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfTokenRepository;

import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

	private final AuthService authService;
	private final SessionAuthenticationService sessionAuthenticationService;
	private final AuthRateLimiter authRateLimiter;
	private final CsrfTokenRepository csrfTokenRepository;

	public AuthController(AuthService authService, SessionAuthenticationService sessionAuthenticationService,
			AuthRateLimiter authRateLimiter, CsrfTokenRepository csrfTokenRepository) {
		this.authService = authService;
		this.sessionAuthenticationService = sessionAuthenticationService;
		this.authRateLimiter = authRateLimiter;
		this.csrfTokenRepository = csrfTokenRepository;
	}

	@GetMapping("/session")
	public ResponseEntity<ApiResponse<AuthSessionResponse>> session(
			@AuthenticationPrincipal SessionPrincipal principal,
			HttpServletRequest request,
			HttpServletResponse response) {
		csrfTokenRepository.loadDeferredToken(request, response).get();
		return ResponseEntity.ok(ApiResponse.success(new AuthSessionResponse(principal != null)));
	}

	@PostMapping("/register")
	public ResponseEntity<ApiResponse<String>> register(@Valid @RequestBody RegisterRequest request,
			HttpServletRequest httpRequest) {
		authRateLimiter.checkRegistrationAttempt(httpRequest.getRemoteAddr());
		authService.register(request, httpRequest.getRemoteAddr());
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(ApiResponse.success("Registration successful. Please check your email for a verification code."));
	}

	@PostMapping("/verify-email")
	public ResponseEntity<ApiResponse<String>> verifyEmail(
			@Valid @RequestBody VerifyEmailRequest request,
			HttpServletRequest httpRequest,
			HttpServletResponse response) {
		authRateLimiter.checkCodeVerification(IdentityNormalizer.normalizeEmail(request.getEmail()),
				httpRequest.getRemoteAddr());
		UUID userId = authService.verifyEmail(request.getEmail(), request.getCode());
		sessionAuthenticationService.authenticate(userId, httpRequest, response);
		return ResponseEntity.ok(ApiResponse.success("Email verified successfully."));
	}

	@PostMapping("/resend-verification")
	public ResponseEntity<ApiResponse<String>> resendVerification(
			@Valid @RequestBody ResendVerificationRequest request,
			HttpServletRequest httpRequest) {
		authRateLimiter.checkCodeIssue(IdentityNormalizer.normalizeEmail(request.getEmail()),
				httpRequest.getRemoteAddr());
		authService.resendVerification(request.getEmail());
		return ResponseEntity.ok(ApiResponse.success("Verification code sent. Please check your email."));
	}

	@PostMapping("/login")
	public ResponseEntity<ApiResponse<LoginResponse>> login(
			@Valid @RequestBody LoginRequest request,
			HttpServletRequest httpRequest,
			HttpServletResponse response) {
		authRateLimiter.checkLogin(IdentityNormalizer.normalizeEmail(request.getEmail()),
				httpRequest.getRemoteAddr());
		AuthService.LoginResult result = authService.login(request);
		if (result.requiresTwoFactor()) {
			sessionAuthenticationService.beginTwoFactor(result.userId(), httpRequest, response);
			return ResponseEntity.ok(ApiResponse.success(LoginResponse.requires2fa()));
		}
		sessionAuthenticationService.authenticate(result.userId(), httpRequest, response);
		return ResponseEntity.ok(ApiResponse.success(LoginResponse.success()));
	}

	@PostMapping("/login/verify")
	public ResponseEntity<ApiResponse<String>> verifyLogin(
			@Valid @RequestBody LoginVerifyRequest request,
			HttpServletRequest httpRequest,
			HttpServletResponse response) {
		UUID userId = sessionAuthenticationService.requirePendingTwoFactorUser(httpRequest);
		authRateLimiter.checkCodeVerification(userId.toString(), httpRequest.getRemoteAddr());
		try {
			authService.verify2faLogin(userId, request);
		} catch (BadCredentialsException ex) {
			sessionAuthenticationService.recordPendingTwoFactorFailure(httpRequest);
			throw ex;
		}
		sessionAuthenticationService.authenticate(userId, httpRequest, response);
		return ResponseEntity.ok(ApiResponse.success("2FA verification successful."));
	}

	@PostMapping("/forgot-password")
	public ResponseEntity<ApiResponse<Boolean>> forgotPassword(
			@Valid @RequestBody ForgotPasswordRequest request,
			HttpServletRequest httpRequest) {
			authRateLimiter.checkPasswordResetIssue(IdentityNormalizer.normalizeEmail(request.getEmail()),
					httpRequest.getRemoteAddr());
		boolean resetRequestIssued = true;
		try {
			authService.forgotPassword(request.getEmail());
		} catch (ResourceNotFoundException ignored) {
			resetRequestIssued = false;
		}
		return ResponseEntity.ok(ApiResponse.success(resetRequestIssued));
	}

	@PostMapping("/reset-password")
	public ResponseEntity<ApiResponse<String>> resetPassword(
			@Valid @RequestBody ResetPasswordRequest request,
			HttpServletRequest httpRequest) {
		authRateLimiter.checkCodeVerification(IdentityNormalizer.normalizeEmail(request.getEmail()),
				httpRequest.getRemoteAddr());
		authService.resetPassword(request.getEmail(), request.getCode(), request.getNewPassword());
		return ResponseEntity.ok(ApiResponse.success(
				"Password has been reset successfully. You can now log in with your new password."));
	}

	@PostMapping("/verify-reset-code")
	public ResponseEntity<ApiResponse<String>> verifyResetCode(
			@Valid @RequestBody ResetPasswordCodeRequest request,
			HttpServletRequest httpRequest) {
		authRateLimiter.checkCodeVerification(IdentityNormalizer.normalizeEmail(request.getEmail()),
				httpRequest.getRemoteAddr());
		authService.verifyResetCode(request.getEmail(), request.getCode());
		return ResponseEntity.ok(ApiResponse.success("Reset code verified."));
	}
}
