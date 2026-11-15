package com.aitquiz.backend.game.service;

import com.aitquiz.backend.game.entity.GameAnswer;
import com.aitquiz.backend.game.repository.GameAnswerRepository;
import com.aitquiz.backend.game.repository.GameRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Slf4j
public class GameLifecycleService {

    private final GameRepository gameRepository;
    private final GameAnswerRepository gameAnswerRepository;
    private final GameCompletionService gameCompletionService;
    private final GameOrchestrator gameOrchestrator;

    public GameLifecycleService(GameRepository gameRepository,
                                GameAnswerRepository gameAnswerRepository,
                                GameCompletionService gameCompletionService,
                                @Lazy GameOrchestrator gameOrchestrator) {
        this.gameRepository = gameRepository;
        this.gameAnswerRepository = gameAnswerRepository;
        this.gameCompletionService = gameCompletionService;
        this.gameOrchestrator = gameOrchestrator;
    }

    @Transactional
    public void finishGameByRoomCode(String roomCode) {
        gameCompletionService.finishByRoomCode(roomCode);
    }

    @Transactional
    public void handlePlayerLeft(String roomCode, UUID userId) {
        gameRepository.findByRoomCode(roomCode).ifPresent(game -> {
            List<GameAnswer> answers = gameAnswerRepository.findByGameIdAndUserId(game.getId(), userId);
            if (answers != null && !answers.isEmpty()) {
                gameAnswerRepository.deleteAll(answers);
                log.info("Deleted {} answers for user {} who left active game {}",
                        answers.size(), userId, game.getId());
            }
            gameOrchestrator.handlePlayerLeft(roomCode, userId);
        });
    }

}
