package com.aitquiz.backend.game.service;

import com.aitquiz.backend.game.repository.GameQuestionRepository;
import com.aitquiz.backend.game.repository.GameRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class GameQuestionHistoryService {

    private final GameRepository gameRepository;
    private final GameQuestionRepository gameQuestionRepository;

    public GameQuestionHistoryService(GameRepository gameRepository,
                                      GameQuestionRepository gameQuestionRepository) {
        this.gameRepository = gameRepository;
        this.gameQuestionRepository = gameQuestionRepository;
    }

    @Transactional(readOnly = true)
    public List<String> findLatestQuestions(Long categoryId, Long subcategoryId) {
        return gameRepository
                .findFirstByRoom_CategoryEntity_IdAndRoom_SubcategoryEntity_IdOrderByStartedAtDesc(
                        categoryId, subcategoryId)
                .map(game -> gameQuestionRepository.findQuestionContentsByGameId(game.getId()))
                .orElseGet(List::of);
    }
}
