package com.quizgame.backend.auth.controller;

import com.quizgame.backend.auth.dto.LoginRequest;
import com.quizgame.backend.auth.dto.RegisterRequest;
import com.quizgame.backend.auth.dto.TokenResponse;
import com.quizgame.backend.auth.service.AuthService;
import com.quizgame.backend.common.dto.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Authentication endpoints: register and login.
 * All responses use the ApiResponse envelope.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

	private final AuthService authService;

	public AuthController(AuthService authService) {
		this.authService = authService;
	}

	@PostMapping("/register")
	public ResponseEntity<ApiResponse<TokenResponse>> register(
			@Valid @RequestBody RegisterRequest request) {

		TokenResponse tokens = authService.register(request);
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(ApiResponse.success(tokens));
	}

	@PostMapping("/login")
	public ResponseEntity<ApiResponse<TokenResponse>> login(
			@Valid @RequestBody LoginRequest request) {

		TokenResponse tokens = authService.login(request);
		return ResponseEntity.ok(ApiResponse.success(tokens));
	}
}
