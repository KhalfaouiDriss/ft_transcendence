package com.aitquiz.backend.ai.adapter;

import com.aitquiz.backend.ai.dto.*;
import com.aitquiz.backend.ai.exception.AiServiceException;
import com.aitquiz.backend.ai.port.AiQuestionPort;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Component
@Slf4j
public class AiQuestionAdapter implements AiQuestionPort {

    private final RestClient aiRestClient;

    public AiQuestionAdapter(RestClient aiRestClient) {
        this.aiRestClient = aiRestClient;
    }

    @Override
    public List<GeneratedQuestionDto> generateQuestions(
            String category,
            List<String> subcategories,
            int count,
            List<String> history) {

        String subcategory = (subcategories != null && !subcategories.isEmpty())
                ? String.join(", ", subcategories)
                : (category != null ? category : "General");

        String effectiveCategory = (category != null && !category.isBlank()) ? category : "General";
        List<String> effectiveHistory = history == null
                ? List.of()
                : history.stream()
                        .filter(Objects::nonNull)
                        .map(String::trim)
                        .filter(question -> !question.isEmpty())
                        .toList();

        AiGenerateRequest request = AiGenerateRequest.builder()
                .category(effectiveCategory)
                .subcategory(subcategory)
                .numberOfQuestions(count > 0 ? count : 4)
                .history(effectiveHistory)
                .build();

        log.info("Sending request to AI service: category='{}', subcategory='{}', count={}, historySize={}",
                effectiveCategory, subcategory, request.getNumberOfQuestions(), effectiveHistory.size());

        try {
            AiGenerateResponse response = aiRestClient.post()
                    .uri("/quiz/generate")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(AiGenerateResponse.class);

            if (response == null || response.getQuestions() == null || response.getQuestions().isEmpty()) {
                log.warn("AI service returned empty questions response");
                throw new AiServiceException("AI service returned empty response");
            }

            List<GeneratedQuestionDto> generatedList = response.getQuestions().stream()
                    .map(this::toGeneratedQuestionDto)
                    .collect(Collectors.toList());

            log.info("Successfully generated {} questions from AI service", generatedList.size());
            return generatedList;
        } catch (Exception e) {
            log.error("Failed to generate questions from AI service: {}", e.getMessage(), e);
            throw new AiServiceException("Failed to generate questions from AI service: " + e.getMessage(), e);
        }
    }

    private GeneratedQuestionDto toGeneratedQuestionDto(AiQuestion q) {
        String correctAnswer = q.getAnswer() != null ? q.getAnswer().trim() : "";
        List<GeneratedAnswerDto> answers = new ArrayList<>();

        if (q.getChoices() != null) {
            for (String choice : q.getChoices()) {
                boolean isCorrect = choice != null && choice.trim().equalsIgnoreCase(correctAnswer);
                answers.add(new GeneratedAnswerDto(choice, isCorrect));
            }
        }

        return new GeneratedQuestionDto(q.getQuestion(), answers);
    }
}
