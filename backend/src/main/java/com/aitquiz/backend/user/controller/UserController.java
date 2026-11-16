package com.aitquiz.backend.user.controller;

import com.aitquiz.backend.common.dto.ApiResponse;
import com.aitquiz.backend.auth.security.SessionPrincipal;
import com.aitquiz.backend.leaderboard.dto.PlayerStatsDto;
import com.aitquiz.backend.leaderboard.service.PlayerStatsService;
import com.aitquiz.backend.user.dto.MatchHistoryDto;
import com.aitquiz.backend.user.dto.MatchPersonalStatsDto;
import com.aitquiz.backend.user.dto.UpdateProfileRequest;
import com.aitquiz.backend.user.dto.UserProfileDto;
import com.aitquiz.backend.user.dto.AchievementDto;
import com.aitquiz.backend.user.dto.ChangePasswordRequest;
import com.aitquiz.backend.user.service.AchievementService;
import com.aitquiz.backend.user.service.MatchHistoryService;
import com.aitquiz.backend.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import java.util.List;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

	private final UserService userService;
	private final PlayerStatsService playerStatsService;
	private final MatchHistoryService matchHistoryService;
	private final AchievementService achievementService;

	public UserController(UserService userService,
			PlayerStatsService playerStatsService,
			MatchHistoryService matchHistoryService,
			AchievementService achievementService) {
		this.userService = userService;
		this.playerStatsService = playerStatsService;
		this.matchHistoryService = matchHistoryService;
		this.achievementService = achievementService;
	}

	@GetMapping("/me")
	public ResponseEntity<ApiResponse<UserProfileDto>> getMe(
			@AuthenticationPrincipal SessionPrincipal principal) {

		UUID userId = principal.userId();
		UserProfileDto profile = userService.getProfile(userId);
		return ResponseEntity.ok(ApiResponse.success(profile));
	}

	@PutMapping("/me")
	public ResponseEntity<ApiResponse<UserProfileDto>> updateMe(
			@AuthenticationPrincipal SessionPrincipal principal,
			@Valid @RequestBody UpdateProfileRequest request) {

		UUID userId = principal.userId();
		UserProfileDto profile = userService.updateProfile(userId, request);
		return ResponseEntity.ok(ApiResponse.success(profile));
	}

	@PutMapping("/me/password")
	public ResponseEntity<ApiResponse<String>> changePassword(
			@AuthenticationPrincipal SessionPrincipal principal,
			@Valid @RequestBody ChangePasswordRequest request) {

		UUID userId = principal.userId();
		userService.changePassword(userId, request);
		return ResponseEntity.ok(ApiResponse.success("Password has been changed successfully."));
	}


	@DeleteMapping("/me")
	public ResponseEntity<ApiResponse<String>> deleteMe(
			@AuthenticationPrincipal SessionPrincipal principal) {

		UUID userId = principal.userId();
		userService.deleteAccount(userId);
		return ResponseEntity.ok(ApiResponse.success("Account has been deleted."));
	}

	@GetMapping("/{id}/stats")
	public ResponseEntity<ApiResponse<PlayerStatsDto>> getUserStats(@PathVariable UUID id) {
		PlayerStatsDto stats = playerStatsService.getPlayerStats(id);
		return ResponseEntity.ok(ApiResponse.success(stats));
	}

	@GetMapping("/{id}/matches")
	public ResponseEntity<ApiResponse<List<MatchHistoryDto>>> getUserMatches(@PathVariable UUID id) {
		List<MatchHistoryDto> matches = matchHistoryService.getUserMatchHistory(id);
		return ResponseEntity.ok(ApiResponse.success(matches));
	}

	@GetMapping("/me/matches/{gameId}/stats")
	public ResponseEntity<ApiResponse<MatchPersonalStatsDto>> getMyMatchStats(
			@AuthenticationPrincipal SessionPrincipal principal,
			@PathVariable String gameId) {
		UUID userId = principal.userId();
		MatchPersonalStatsDto stats = matchHistoryService.getMatchPersonalStats(userId, gameId);
		return ResponseEntity.ok(ApiResponse.success(stats));
	}

	@GetMapping("/{id}/achievements")
	public ResponseEntity<ApiResponse<List<AchievementDto>>> getUserAchievements(@PathVariable UUID id) {
		List<AchievementDto> achievements = achievementService.getUserAchievements(id);
		return ResponseEntity.ok(ApiResponse.success(achievements));
	}
}
