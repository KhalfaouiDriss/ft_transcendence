package com.quizgame.backend.ai.adapter;

import com.quizgame.backend.ai.dto.*;
import com.quizgame.backend.ai.exception.AiServiceException;
import com.quizgame.backend.ai.port.AiQuestionPort;
import com.quizgame.backend.category.entity.Category;
import com.quizgame.backend.question.entity.Answer;
import com.quizgame.backend.question.entity.Question;
import com.quizgame.backend.question.entity.QuestionSource;
import com.quizgame.backend.question.repository.AnswerRepository;
import com.quizgame.backend.question.repository.QuestionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Component
public class AiQuestionAdapter implements AiQuestionPort {

    private static final Logger log = LoggerFactory.getLogger(AiQuestionAdapter.class);

    private final RestClient aiRestClient;
    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;

    public AiQuestionAdapter(RestClient aiRestClient,
                             QuestionRepository questionRepository,
                             AnswerRepository answerRepository) {
        this.aiRestClient = aiRestClient;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
    }

    @Override
    public CompletableFuture<List<GeneratedQuestionDto>> generateQuestions(
            String category,
            List<String> subcategories,
            int count) {

        return CompletableFuture.supplyAsync(() -> {
            String subcategory = (subcategories != null && !subcategories.isEmpty())
                    ? String.join(", ", subcategories)
                    : (category != null ? category : "General");

            String effectiveCategory = (category != null && !category.isBlank()) ? category : "General";

            AiGenerateRequest request = AiGenerateRequest.builder()
                    .category(effectiveCategory)
                    .subcategory(subcategory)
                    .numberOfQuestions(count > 0 ? count : 4)
                    .build();

            log.info("Sending request to AI service: category='{}', subcategory='{}', count={}",
                    effectiveCategory, subcategory, request.getNumberOfQuestions());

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
        });
    }

    @Transactional
    public List<Question> saveGeneratedQuestions(List<GeneratedQuestionDto> dtos, Category category) {
        List<Question> savedQuestions = new ArrayList<>();
        for (GeneratedQuestionDto dto : dtos) {
            Question question = Question.builder()
                    .content(dto.content())
                    .category(category)
                    .source(QuestionSource.AI_GENERATED)
                    .answers(new ArrayList<>())
                    .build();

            question = questionRepository.save(question);

            for (GeneratedAnswerDto answerDto : dto.answers()) {
                Answer answer = Answer.builder()
                        .question(question)
                        .content(answerDto.content())
                        .isCorrect(answerDto.isCorrect())
                        .build();

                answer = answerRepository.save(answer);
                question.getAnswers().add(answer);
            }
            savedQuestions.add(question);
        }
        return savedQuestions;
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
