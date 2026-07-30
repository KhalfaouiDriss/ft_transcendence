package com.quizgame.backend.websocket.controller;

import com.quizgame.backend.game.dto.AnswerSubmissionResponse;
import com.quizgame.backend.game.service.GameOrchestrator;
import com.quizgame.backend.room.dto.RoomDto;
import com.quizgame.backend.room.service.RoomService;
import com.quizgame.backend.websocket.dto.GameEventType;
import com.quizgame.backend.websocket.dto.WebSocketAnswerRequest;
import com.quizgame.backend.websocket.publisher.GameEventPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.UUID;

/**
 * Controller handling STOMP incoming message routes:
 * /app/room/{code}/ready
 * /app/room/{code}/start
 * /app/room/{code}/answer
 */
@Controller
public class GameWebSocketController {

    private static final Logger log = LoggerFactory.getLogger(GameWebSocketController.class);

    private final RoomService roomService;
    private final GameOrchestrator gameOrchestrator;
    private final GameEventPublisher eventPublisher;

    public GameWebSocketController(RoomService roomService,
                                  GameOrchestrator gameOrchestrator,
                                  GameEventPublisher eventPublisher) {
        this.roomService = roomService;
        this.gameOrchestrator = gameOrchestrator;
        this.eventPublisher = eventPublisher;
    }

    @MessageMapping("/room/{code}/ready")
    public void toggleReady(@DestinationVariable("code") String roomCode, Principal principal) {
        UUID userId = extractUserId(principal);
        log.info("STOMP toggleReady for room {} by user {}", roomCode, userId);

        RoomDto updatedRoom = roomService.toggleReady(roomCode, userId);
        eventPublisher.publishRoomState(roomCode, GameEventType.PLAYER_READY, updatedRoom);
    }

    @MessageMapping("/room/{code}/start")
    public void startGame(@DestinationVariable("code") String roomCode, Principal principal) {
        UUID userId = extractUserId(principal);
        log.info("STOMP startGame for room {} by host {}", roomCode, userId);

        gameOrchestrator.startGame(roomCode, userId);
    }

    @MessageMapping("/room/{code}/answer")
    @SendToUser("/queue/answer-receipt")
    public AnswerSubmissionResponse submitAnswer(@DestinationVariable("code") String roomCode,
                             @Payload(required = false) WebSocketAnswerRequest request,
                             Principal principal) {
        UUID userId = extractUserId(principal);
        UUID answerId = (request != null) ? request.getAnswerId() : null;

        log.info("STOMP submitAnswer for room {} by user {}: answerId={}", roomCode, userId, answerId);

        return gameOrchestrator.submitAnswer(roomCode, userId, answerId);
    }

    @MessageExceptionHandler
    @SendToUser("/queue/errors")
    public String handleException(Exception ex) {
        log.error("Error processing STOMP message: {}", ex.getMessage());
        return "Error: " + ex.getMessage();
    }

    private UUID extractUserId(Principal principal) {
        if (principal == null || principal.getName() == null) {
            throw new IllegalStateException("Unauthenticated STOMP user");
        }
        try {
            return UUID.fromString(principal.getName());
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException("Invalid user principal ID: " + principal.getName());
        }
    }
}
