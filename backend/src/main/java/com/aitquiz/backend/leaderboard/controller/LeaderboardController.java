package com.aitquiz.backend.leaderboard.controller;

import com.aitquiz.backend.common.dto.ApiResponse;
import com.aitquiz.backend.leaderboard.dto.LeaderboardEntryDto;
import com.aitquiz.backend.leaderboard.service.LeaderboardService;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/leaderboard")
public class LeaderboardController {

	private final LeaderboardService leaderboardService;

	public LeaderboardController(LeaderboardService leaderboardService) {
		this.leaderboardService = leaderboardService;
	}

	@GetMapping
	public ResponseEntity<ApiResponse<Page<LeaderboardEntryDto>>> getLeaderboard(
			@RequestParam(required = false) String search,
			@RequestParam(required = false) String searchQuery,
			@RequestParam(required = false) String category,
			@RequestParam(required = false) String sortBy,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size) {

		String effectiveSearch = (search != null && !search.isBlank()) ? search : searchQuery;
		Page<LeaderboardEntryDto> leaderboard = leaderboardService.getLeaderboard(effectiveSearch, category, sortBy,
				page, size);
		return ResponseEntity.ok(ApiResponse.success(leaderboard));
	}
}
