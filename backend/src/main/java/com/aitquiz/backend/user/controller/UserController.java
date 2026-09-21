package com.aitquiz.backend.user.controller;

import com.aitquiz.backend.common.dto.ApiResponse;
import com.aitquiz.backend.leaderboard.dto.PlayerStatsDto;
import com.aitquiz.backend.leaderboard.service.PlayerStatsService;
import com.aitquiz.backend.user.dto.MatchHistoryDto;
import com.aitquiz.backend.user.dto.MatchPersonalStatsDto;
import com.aitquiz.backend.user.dto.UpdateProfileRequest;
import com.aitquiz.backend.user.dto.UserProfileDto;
import com.aitquiz.backend.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

	private final UserService userService;
	private final PlayerStatsService playerStatsService;
	private final com.aitquiz.backend.user.service.MatchHistoryService matchHistoryService;
	private final com.aitquiz.backend.user.service.AchievementService achievementService;

	public UserController(UserService userService,
			PlayerStatsService playerStatsService,
			com.aitquiz.backend.user.service.MatchHistoryService matchHistoryService,
			com.aitquiz.backend.user.service.AchievementService achievementService) {
		this.userService = userService;
		this.playerStatsService = playerStatsService;
		this.matchHistoryService = matchHistoryService;
		this.achievementService = achievementService;
	}

	@GetMapping("/me")
	public ResponseEntity<ApiResponse<UserProfileDto>> getMe(
			@AuthenticationPrincipal UserDetails userDetails) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		UserProfileDto profile = userService.getProfile(userId);
		return ResponseEntity.ok(ApiResponse.success(profile));
	}

	@PutMapping("/me")
	public ResponseEntity<ApiResponse<UserProfileDto>> updateMe(
			@AuthenticationPrincipal UserDetails userDetails,
			@Valid @RequestBody UpdateProfileRequest request) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		UserProfileDto profile = userService.updateProfile(userId, request);
		return ResponseEntity.ok(ApiResponse.success(profile));
	}

	@PutMapping("/me/password")
	public ResponseEntity<ApiResponse<String>> changePassword(
			@AuthenticationPrincipal UserDetails userDetails,
			@Valid @RequestBody com.aitquiz.backend.user.dto.ChangePasswordRequest request) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		userService.changePassword(userId, request);
		return ResponseEntity.ok(ApiResponse.success("Password has been changed successfully."));
	}


	@DeleteMapping("/me")
	public ResponseEntity<ApiResponse<String>> deleteMe(
			@AuthenticationPrincipal UserDetails userDetails) {

		UUID userId = UUID.fromString(userDetails.getUsername());
		userService.deleteAccount(userId);
		return ResponseEntity.ok(ApiResponse.success("Account has been deleted."));
	}

	@GetMapping("/{id}/stats")
	public ResponseEntity<ApiResponse<PlayerStatsDto>> getUserStats(@PathVariable UUID id) {
		PlayerStatsDto stats = playerStatsService.getPlayerStats(id);
		return ResponseEntity.ok(ApiResponse.success(stats));
	}

	@GetMapping("/{id}/matches")
	public ResponseEntity<ApiResponse<java.util.List<MatchHistoryDto>>> getUserMatches(@PathVariable UUID id) {
		java.util.List<com.aitquiz.backend.user.dto.MatchHistoryDto> matches = matchHistoryService.getUserMatchHistory(id);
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

	@GetMapping("/{id}/achievements")
	public ResponseEntity<ApiResponse<java.util.List<com.aitquiz.backend.user.dto.AchievementDto>>> getUserAchievements(@PathVariable UUID id) {
		java.util.List<com.aitquiz.backend.user.dto.AchievementDto> achievements = achievementService.getUserAchievements(id);
		return ResponseEntity.ok(ApiResponse.success(achievements));
	}
}
