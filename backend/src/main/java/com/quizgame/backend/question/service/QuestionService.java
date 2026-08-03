package com.quizgame.backend.question.service;

import com.quizgame.backend.category.entity.Category;
import com.quizgame.backend.question.entity.Question;
import com.quizgame.backend.question.entity.QuestionSource;
import com.quizgame.backend.question.repository.QuestionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class QuestionService {

    private static final Logger log = LoggerFactory.getLogger(QuestionService.class);
    private final QuestionRepository questionRepository;
    private final com.quizgame.backend.ai.port.AiQuestionPort aiQuestionPort;
    private final com.quizgame.backend.question.repository.AnswerRepository answerRepository;

    public QuestionService(QuestionRepository questionRepository, com.quizgame.backend.ai.port.AiQuestionPort aiQuestionPort, com.quizgame.backend.question.repository.AnswerRepository answerRepository) {
        this.questionRepository = questionRepository;
        this.aiQuestionPort = aiQuestionPort;
        this.answerRepository = answerRepository;
    }

    @Transactional
    public List<Question> generateAndStoreQuestions(Category category, String categoryName, String subcategory, int count) {
        try {
            List<String> subcategories = subcategory != null ? List.of(subcategory) : List.of();
            List<com.quizgame.backend.ai.dto.GeneratedQuestionDto> generatedDtos = aiQuestionPort.generateQuestions(categoryName, subcategories, count)
                    .get(45, java.util.concurrent.TimeUnit.SECONDS);

            List<Question> savedQuestions = new java.util.ArrayList<>();
            for (com.quizgame.backend.ai.dto.GeneratedQuestionDto dto : generatedDtos) {
                if (dto.content() == null || dto.content().trim().isEmpty())
                    continue;
                if (dto.answers() == null || dto.answers().size() != 4)
                    continue;
                long correctCount = dto.answers().stream().filter(a -> a.isCorrect()).count();
                if (correctCount != 1)
                    continue;
                Question question = Question.builder()
                        .content(dto.content())
                        .category(category)
                        .source(QuestionSource.AI_GENERATED)
                        .answers(new java.util.ArrayList<>())
                        .build();

                question = questionRepository.save(question);

                for (com.quizgame.backend.ai.dto.GeneratedAnswerDto answerDto : dto.answers()) {
                    com.quizgame.backend.question.entity.Answer answer = com.quizgame.backend.question.entity.Answer.builder()
                            .question(question)
                            .content(answerDto.content())
                            .isCorrect(answerDto.isCorrect())
                            .build();

                    answer = answerRepository.save(answer);
                    question.getAnswers().add(answer);
                }
                savedQuestions.add(question);
            }
            
            if (savedQuestions.isEmpty())
                throw new IllegalStateException("Failed to generate valid AI questions.");
            return savedQuestions;

        } catch (Exception e) {
            log.error("Error generating and storing questions: {}", e.getMessage(), e);
            throw new RuntimeException("Unable to generate quiz questions", e);
        }
    }
}
