package com.aitquiz.backend.game.controller;

import com.aitquiz.backend.common.dto.ApiResponse;
import com.aitquiz.backend.auth.security.SessionPrincipal;
import com.aitquiz.backend.game.dto.AnswerSubmissionRequest;
import com.aitquiz.backend.game.dto.AnswerSubmissionResponse;
import com.aitquiz.backend.game.dto.GameStateDto;
import com.aitquiz.backend.game.service.GameOrchestrator;
import com.aitquiz.backend.game.service.GameService;
import com.aitquiz.backend.websocket.dto.QuestionBroadcastDto;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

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
            @AuthenticationPrincipal SessionPrincipal principal,
            @PathVariable String code) {
        GameStateDto gameState = gameService.getGameState(code, principal.userId());
        return ResponseEntity.ok(ApiResponse.success(gameState));
    }

	@GetMapping("/{code}/game/live")
    public ResponseEntity<ApiResponse<QuestionBroadcastDto>> getLiveGameState(
            @PathVariable String code) {
        QuestionBroadcastDto liveState = gameOrchestrator.getCurrentState(code);
        return ResponseEntity.ok(ApiResponse.success(liveState));
    }

	@PostMapping("/{code}/game/answer")
    public ResponseEntity<ApiResponse<AnswerSubmissionResponse>> submitAnswer(
            @AuthenticationPrincipal SessionPrincipal principal,
            @PathVariable String code,
            @RequestBody AnswerSubmissionRequest request) {
        AnswerSubmissionResponse response = gameOrchestrator.submitAnswer(
                code, principal.userId(), request.getAnswerId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
