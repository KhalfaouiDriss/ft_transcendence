package com.aitquiz.backend.question.service;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.question.entity.Question;
import com.aitquiz.backend.question.entity.QuestionSource;
import com.aitquiz.backend.question.repository.QuestionRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Slf4j
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final com.aitquiz.backend.ai.port.AiQuestionPort aiQuestionPort;
    private final com.aitquiz.backend.question.repository.AnswerRepository answerRepository;

    public QuestionService(QuestionRepository questionRepository, com.aitquiz.backend.ai.port.AiQuestionPort aiQuestionPort, com.aitquiz.backend.question.repository.AnswerRepository answerRepository) {
        this.questionRepository = questionRepository;
        this.aiQuestionPort = aiQuestionPort;
        this.answerRepository = answerRepository;
    }

    @Transactional
    public List<Question> generateAndStoreQuestions(Category category, String categoryName, String subcategory, int count) {
        List<com.aitquiz.backend.ai.dto.GeneratedQuestionDto> generatedDtos;
        try {
            List<String> subcategories = subcategory != null ? List.of(subcategory) : List.of();
            generatedDtos = aiQuestionPort.generateQuestions(categoryName, subcategories, count)
                    .get(45, java.util.concurrent.TimeUnit.SECONDS);
        } catch (Exception e) {
            log.warn("AI question generation failed; using predefined questions instead: {}", e.getMessage());
            return loadPredefinedQuestions(category, count, e);
        }

        List<Question> savedQuestions = new ArrayList<>();
        try {
            for (com.aitquiz.backend.ai.dto.GeneratedQuestionDto dto : generatedDtos) {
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

                for (com.aitquiz.backend.ai.dto.GeneratedAnswerDto answerDto : dto.answers()) {
                    com.aitquiz.backend.question.entity.Answer answer = com.aitquiz.backend.question.entity.Answer.builder()
                            .question(question)
                            .content(answerDto.content())
                            .isCorrect(answerDto.isCorrect())
                            .build();

                    answer = answerRepository.save(answer);
                    question.getAnswers().add(answer);
                }
                savedQuestions.add(question);
            }
        } catch (Exception e) {
            log.error("Error generating and storing questions: {}", e.getMessage(), e);
            throw new RuntimeException("Unable to generate quiz questions", e);
        }

        if (savedQuestions.isEmpty()) {
            log.warn("AI service returned no valid questions; using predefined questions instead");
            return loadPredefinedQuestions(category, count, null);
        }
        return savedQuestions;
    }

    private List<Question> loadPredefinedQuestions(Category category, int count, Exception aiFailure) {
        int requestedCount = count > 0 ? count : 4;
        Long categoryId = category != null ? category.getId() : null;
        Map<UUID, Question> selected = new LinkedHashMap<>();

        questionRepository.findRandomQuestionsByCategoryAndSource(
                        categoryId, QuestionSource.PREDEFINED.name(), requestedCount)
                .forEach(question -> selected.put(question.getId(), question));

        if (selected.size() < requestedCount) {
            questionRepository.findRandomQuestionsBySource(
                            QuestionSource.PREDEFINED.name(), requestedCount)
                    .forEach(question -> selected.putIfAbsent(question.getId(), question));
        }

        List<Question> fallback = selected.values().stream().limit(requestedCount).toList();
        if (fallback.isEmpty()) {
            throw new RuntimeException("Unable to generate quiz questions and no predefined questions are available", aiFailure);
        }

        log.info("Using {} predefined questions as an AI fallback", fallback.size());
        return fallback;
    }
}
