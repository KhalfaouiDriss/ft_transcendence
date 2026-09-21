package com.aitquiz.backend.game.controller;

import com.aitquiz.backend.common.dto.ApiResponse;
import com.aitquiz.backend.game.dto.AnswerSubmissionRequest;
import com.aitquiz.backend.game.dto.AnswerSubmissionResponse;
import com.aitquiz.backend.game.dto.GameStateDto;
import com.aitquiz.backend.game.service.GameOrchestrator;
import com.aitquiz.backend.game.service.GameService;
import com.aitquiz.backend.websocket.dto.QuestionBroadcastDto;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/rooms")
public class GameController {

    private final GameService gameService;
    private final GameOrchestrator gameOrchestrator;

    public GameController(GameService gameService, GameOrchestrator gameOrchestrator) {
        this.gameService = gameService;
        this.gameOrchestrator = gameOrchestrator;
    }

	@GetMapping("/{code}/game")
    public ResponseEntity<ApiResponse<GameStateDto>> getGameState(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        GameStateDto gameState = gameService.getGameState(code, userId);
        return ResponseEntity.ok(ApiResponse.success(gameState));
    }

	@GetMapping("/{code}/game/live")
    public ResponseEntity<ApiResponse<QuestionBroadcastDto>> getLiveGameState(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        QuestionBroadcastDto liveState = gameOrchestrator.getCurrentState(code);
        return ResponseEntity.ok(ApiResponse.success(liveState));
    }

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
