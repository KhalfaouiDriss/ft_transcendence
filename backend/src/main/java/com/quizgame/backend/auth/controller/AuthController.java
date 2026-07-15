package com.quizgame.backend.auth.controller;

import com.quizgame.backend.auth.dto.LoginRequest;
import com.quizgame.backend.auth.dto.RegisterRequest;
import com.quizgame.backend.auth.dto.TokenResponse;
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
 * Authentication endpoints: register and login.
 * All responses use the ApiResponse envelope.
 */
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Register and login endpoints — no JWT required")
public class AuthController {

	private final AuthService authService;

	public AuthController(AuthService authService) {
		this.authService = authService;
	}

	@Operation(summary = "Register a new user", description = "Creates a new user account and returns JWT access + refresh tokens.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "201", description = "User created successfully", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Validation error", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Email or nickname already taken", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/register")
	public ResponseEntity<ApiResponse<TokenResponse>> register(
			@Valid @RequestBody RegisterRequest request) {

		TokenResponse tokens = authService.register(request);
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(ApiResponse.success(tokens));
	}

	@Operation(summary = "Login with email and password", description = "Authenticates a user and returns JWT access + refresh tokens.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Login successful", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Invalid credentials", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@SecurityRequirements
	@PostMapping("/login")
	public ResponseEntity<ApiResponse<TokenResponse>> login(
			@Valid @RequestBody LoginRequest request) {

		TokenResponse tokens = authService.login(request);
		return ResponseEntity.ok(ApiResponse.success(tokens));
	}
}
