package com.quizgame.backend.user.controller;

import com.quizgame.backend.common.dto.ApiResponse;
import com.quizgame.backend.leaderboard.dto.PlayerStatsDto;
import com.quizgame.backend.leaderboard.service.PlayerStatsService;
import com.quizgame.backend.user.dto.MatchHistoryDto;
import com.quizgame.backend.user.dto.MatchPersonalStatsDto;
import com.quizgame.backend.user.dto.UpdateProfileRequest;
import com.quizgame.backend.user.dto.UserProfileDto;
import com.quizgame.backend.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users", description = "User profile management — requires an authenticated session")
public class UserController {

	private final UserService userService;
	private final PlayerStatsService playerStatsService;
	private final com.quizgame.backend.user.service.MatchHistoryService matchHistoryService;
	private final com.quizgame.backend.user.service.AchievementService achievementService;

	public UserController(UserService userService,
			PlayerStatsService playerStatsService,
			com.quizgame.backend.user.service.MatchHistoryService matchHistoryService,
			com.quizgame.backend.user.service.AchievementService achievementService) {
		this.userService = userService;
		this.playerStatsService = playerStatsService;
		this.matchHistoryService = matchHistoryService;
		this.achievementService = achievementService;
	}

	@Operation(summary = "Get current user profile", description = "Returns the authenticated user's profile.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Profile returned"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@GetMapping("/me")
	public ResponseEntity<ApiResponse<UserProfileDto>> getMe(
			@AuthenticationPrincipal UserDetails userDetails) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		UserProfileDto profile = userService.getProfile(userId);
		return ResponseEntity.ok(ApiResponse.success(profile));
	}

	@Operation(summary = "Update current user profile", description = "Updates nickname and/or email. Changing email resets verification status.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Profile updated"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Nickname or email already taken", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@PutMapping("/me")
	public ResponseEntity<ApiResponse<UserProfileDto>> updateMe(
			@AuthenticationPrincipal UserDetails userDetails,
			@Valid @RequestBody UpdateProfileRequest request) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		UserProfileDto profile = userService.updateProfile(userId, request);
		return ResponseEntity.ok(ApiResponse.success(profile));
	}

	@Operation(summary = "Change current user password", description = "Updates user password after verifying current password.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Password changed successfully"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Invalid password input or mismatch", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@PutMapping("/me/password")
	public ResponseEntity<ApiResponse<String>> changePassword(
			@AuthenticationPrincipal UserDetails userDetails,
			@Valid @RequestBody com.quizgame.backend.user.dto.ChangePasswordRequest request) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		userService.changePassword(userId, request);
		return ResponseEntity.ok(ApiResponse.success("Password has been changed successfully."));
	}


	@Operation(summary = "Delete current user account", description = "Soft-deletes the account. The user row is never removed from the database.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Account deleted"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@DeleteMapping("/me")
	public ResponseEntity<ApiResponse<String>> deleteMe(
			@AuthenticationPrincipal UserDetails userDetails) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		userService.softDelete(userId);
		return ResponseEntity.ok(ApiResponse.success("Account has been deleted."));
	}

	@Operation(summary = "Get user statistics", description = "Returns overall and per-category statistics for a user by ID.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Stats returned"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "User not found", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
	@GetMapping("/{id}/stats")
	public ResponseEntity<ApiResponse<PlayerStatsDto>> getUserStats(@PathVariable UUID id) {
		PlayerStatsDto stats = playerStatsService.getPlayerStats(id);
		return ResponseEntity.ok(ApiResponse.success(stats));
	}

	@Operation(summary = "Get user match history", description = "Returns a list of recent games played by user with participant details.")
	@GetMapping("/{id}/matches")
	public ResponseEntity<ApiResponse<java.util.List<MatchHistoryDto>>> getUserMatches(@PathVariable UUID id) {
		java.util.List<com.quizgame.backend.user.dto.MatchHistoryDto> matches = matchHistoryService.getUserMatchHistory(id);
		return ResponseEntity.ok(ApiResponse.success(matches));
	}

	@GetMapping("/me/matches/{gameId}/stats")
	public ResponseEntity<ApiResponse<MatchPersonalStatsDto>> getMyMatchStats(
			@AuthenticationPrincipal UserDetails userDetails,
			@PathVariable String gameId) {
		UUID userId = UUID.fromString(userDetails.getUsername());
		MatchPersonalStatsDto stats = matchHistoryService.getMatchPersonalStats(userId, gameId);
		return ResponseEntity.ok(ApiResponse.success(stats));
	}

	@Operation(summary = "Get user achievements", description = "Returns list of standard achievements with unlocked status.")
	@GetMapping("/{id}/achievements")
	public ResponseEntity<ApiResponse<java.util.List<com.quizgame.backend.user.dto.AchievementDto>>> getUserAchievements(@PathVariable UUID id) {
		java.util.List<com.quizgame.backend.user.dto.AchievementDto> achievements = achievementService.getUserAchievements(id);
		return ResponseEntity.ok(ApiResponse.success(achievements));
	}
}
