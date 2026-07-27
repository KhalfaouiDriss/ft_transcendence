package com.quizgame.backend.leaderboard.controller;

import com.quizgame.backend.common.dto.ApiResponse;
import com.quizgame.backend.leaderboard.dto.LeaderboardEntryDto;
import com.quizgame.backend.leaderboard.service.LeaderboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/leaderboard")
@Tag(name = "Leaderboard", description = "Global leaderboard and ranking statistics")
public class LeaderboardController {

	private final LeaderboardService leaderboardService;

	public LeaderboardController(LeaderboardService leaderboardService) {
		this.leaderboardService = leaderboardService;
	}

	@Operation(summary = "Get global leaderboard", description = "Returns a paginated list of players filtered by search and category, and sorted by specified filter.")
	@ApiResponses({
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Leaderboard page returned"),
			@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
	})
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
