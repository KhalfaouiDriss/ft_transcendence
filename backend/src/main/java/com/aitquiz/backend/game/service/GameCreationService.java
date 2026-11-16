package com.aitquiz.backend.game.service;

import com.aitquiz.backend.ai.dto.GeneratedQuestionDto;
import com.aitquiz.backend.common.config.AppProperties;
import com.aitquiz.backend.game.entity.Game;
import com.aitquiz.backend.game.entity.GameQuestion;
import com.aitquiz.backend.game.entity.GameStatus;
import com.aitquiz.backend.game.repository.GameRepository;
import com.aitquiz.backend.question.entity.Question;
import com.aitquiz.backend.question.service.QuestionPersistenceService;
import com.aitquiz.backend.question.service.QuestionService;
import com.aitquiz.backend.room.entity.Room;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Slf4j
public class GameCreationService {

    private final QuestionPersistenceService questionPersistenceService;
    private final GameRepository gameRepository;
    private final QuestionService questionService;
    private final GameQuestionHistoryService gameQuestionHistoryService;
    private final AppProperties appProperties;

    public GameCreationService(QuestionPersistenceService questionPersistenceService,
                               GameRepository gameRepository,
                               QuestionService questionService,
                               GameQuestionHistoryService gameQuestionHistoryService,
                               AppProperties appProperties) {
        this.questionPersistenceService = questionPersistenceService;
        this.gameRepository = gameRepository;
        this.questionService = questionService;
        this.gameQuestionHistoryService = gameQuestionHistoryService;
        this.appProperties = appProperties;
    }

    public void createGameForRoom(Room room) {
        int questionsCount = room.getQuestionCount() != null && room.getQuestionCount() > 0
                ? room.getQuestionCount()
                : defaultQuestionsPerGame();
        int timeLimit = appProperties.getGame().getAnswerTimeLimitSeconds() > 0
                ? appProperties.getGame().getAnswerTimeLimitSeconds()
                : 30;

        String subcategory = room.getSubcategoryEntity().getName();
        String categoryName = room.getCategoryEntity().getName();
        List<String> history = gameQuestionHistoryService.findLatestQuestions(
                room.getCategoryEntity().getId(), room.getSubcategoryEntity().getId());

        List<GeneratedQuestionDto> generatedQuestions = questionService.generateQuestions(
                categoryName, subcategory, questionsCount, history);
        Game game = createGame(room, generatedQuestions, timeLimit);
        log.info("Created game {} for room {} with {} questions", game.getId(), room.getCode(),
                generatedQuestions.size());
    }

    @Transactional
    public Game createGame(Room room, List<GeneratedQuestionDto> generatedQuestions, int timeLimit) {
        List<Question> questions = questionPersistenceService.storeQuestions(
                room.getCategoryEntity(), generatedQuestions);

        Game game = Game.builder()
                .room(room)
                .status(GameStatus.IN_PROGRESS)
                .startedAt(LocalDateTime.now())
                .gameQuestions(new ArrayList<>())
                .build();

        for (int i = 0; i < questions.size(); i++) {
            game.getGameQuestions().add(GameQuestion.builder()
                    .game(game)
                    .question(questions.get(i))
                    .orderIndex(i)
                    .timeLimitSecs(timeLimit)
                    .build());
        }

        return gameRepository.save(game);
    }

    private int defaultQuestionsPerGame() {
        int questions = appProperties.getGame().getQuestionsPerGame();
        return questions > 0 ? questions : 4;
    }
}
