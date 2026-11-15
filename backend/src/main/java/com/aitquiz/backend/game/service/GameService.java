package com.aitquiz.backend.game.service;

import com.aitquiz.backend.game.dto.AnswerSubmissionRequest;
import com.aitquiz.backend.game.dto.AnswerSubmissionResponse;
import com.aitquiz.backend.game.dto.GameStateDto;
import com.aitquiz.backend.room.entity.Room;
import com.aitquiz.backend.room.service.RoomGameLifecyclePort;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class GameService implements RoomGameLifecyclePort {

    private final GameQueryService gameQueryService;
    private final GameAnswerService gameAnswerService;
    private final GameCreationService gameCreationService;
    private final GameLifecycleService gameLifecycleService;

    public GameService(GameQueryService gameQueryService,
                       GameAnswerService gameAnswerService,
                       GameCreationService gameCreationService,
                       GameLifecycleService gameLifecycleService) {
        this.gameQueryService = gameQueryService;
        this.gameAnswerService = gameAnswerService;
        this.gameCreationService = gameCreationService;
        this.gameLifecycleService = gameLifecycleService;
    }

    @Override
    public void createGameForRoom(Room room) {
        gameCreationService.createGameForRoom(room);
    }

    public GameStateDto getGameState(String roomCode, UUID userId) {
        return gameQueryService.getGameState(roomCode, userId);
    }

    public AnswerSubmissionResponse submitAnswer(String roomCode,
                                                 UUID userId,
                                                 AnswerSubmissionRequest request,
                                                 int currentQuestionIndex,
                                                 Integer timeTakenMs) {
        return gameAnswerService.submitAnswer(roomCode, userId, request,
                currentQuestionIndex, timeTakenMs);
    }

    @Override
    public void finishGameByRoomCode(String roomCode) {
        gameLifecycleService.finishGameByRoomCode(roomCode);
    }

    @Override
    public void handlePlayerLeft(String roomCode, UUID userId) {
        gameLifecycleService.handlePlayerLeft(roomCode, userId);
    }
}
