package com.quizgame.backend.game.controller;

import com.quizgame.backend.common.dto.ApiResponse;
import com.quizgame.backend.game.dto.AnswerSubmissionRequest;
import com.quizgame.backend.game.dto.AnswerSubmissionResponse;
import com.quizgame.backend.game.dto.GameStateDto;
import com.quizgame.backend.game.service.GameOrchestrator;
import com.quizgame.backend.game.service.GameService;
import com.quizgame.backend.websocket.dto.QuestionBroadcastDto;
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
@RequestMapping("/api/v1/rooms")
@Tag(name = "Game", description = "Game state and REST answer submission")
public class GameController {

    private final GameService gameService;
    private final GameOrchestrator gameOrchestrator;

    public GameController(GameService gameService, GameOrchestrator gameOrchestrator) {
        this.gameService = gameService;
        this.gameOrchestrator = gameOrchestrator;
    }

    @Operation(summary = "Get current game state", description = "Returns the current state of the game in the room, active question, time remaining, and scores.")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Game state retrieved successfully"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Game or room not found", content = @Content(schema = @Schema(implementation = ApiResponse.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "User is not a participant in the room", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
    })
    @GetMapping("/{code}/game")
    public ResponseEntity<ApiResponse<GameStateDto>> getGameState(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        GameStateDto gameState = gameService.getGameState(code, userId);
        return ResponseEntity.ok(ApiResponse.success(gameState));
    }

    @Operation(summary = "Get live orchestrator state", description = "Returns the current question and accurate remaining time from the in-memory game orchestrator. Used for page-refresh recovery during an active game.")
    @GetMapping("/{code}/game/live")
    public ResponseEntity<ApiResponse<QuestionBroadcastDto>> getLiveGameState(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        QuestionBroadcastDto liveState = gameOrchestrator.getCurrentState(code);
        return ResponseEntity.ok(ApiResponse.success(liveState));
    }

    @Operation(summary = "Submit answer for current question", description = "Submits an answer choice for the active question. Answer correctness and points are backend-authoritative.")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Answer submitted successfully"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Invalid request or answer ID"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Game not in progress or answer already submitted", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
    })
    @PostMapping("/{code}/game/answer")
    public ResponseEntity<ApiResponse<AnswerSubmissionResponse>> submitAnswer(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code,
            @RequestBody AnswerSubmissionRequest request) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        AnswerSubmissionResponse response = gameService.submitAnswer(code, userId, request);
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
