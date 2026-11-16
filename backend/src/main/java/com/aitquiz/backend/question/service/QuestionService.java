package com.aitquiz.backend.question.service;

import com.aitquiz.backend.ai.port.AiQuestionPort;
import com.aitquiz.backend.ai.dto.GeneratedQuestionDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

import java.util.List;

@Service
@Slf4j
public class QuestionService {

    private final AiQuestionPort aiQuestionPort;

    public QuestionService(AiQuestionPort aiQuestionPort) {
        this.aiQuestionPort = aiQuestionPort;
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public List<GeneratedQuestionDto> generateQuestions(String categoryName,
                                                        String subcategory,
                                                        int count,
                                                        List<String> history) {
        List<GeneratedQuestionDto> generatedDtos;
        try {
            List<String> subcategories = subcategory != null ? List.of(subcategory) : List.of();
            generatedDtos = aiQuestionPort.generateQuestions(categoryName, subcategories, count, history);
        } catch (RuntimeException e) {
            log.error("AI question generation failed: {}", e.getMessage(), e);
            throw new IllegalStateException("Unable to generate quiz questions", e);
        }

        if (generatedDtos == null || generatedDtos.isEmpty())
            throw new IllegalStateException("AI service returned no valid questions");

        List<GeneratedQuestionDto> validQuestions = generatedDtos.stream()
                .filter(this::isValid)
                .toList();
        if (validQuestions.isEmpty())
            throw new IllegalStateException("AI service returned no valid questions");
        return validQuestions;
    }

    private boolean isValid(GeneratedQuestionDto dto) {
        if (dto == null || dto.content() == null || dto.content().trim().isEmpty())
            return false;
        if (dto.answers() == null || dto.answers().size() != 4 || dto.answers().stream().anyMatch(answer -> answer == null))
            return false;
        return dto.answers().stream().filter(answer -> answer.isCorrect()).count() == 1;
    }
}
