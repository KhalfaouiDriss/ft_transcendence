package com.quizgame.backend.ai.port;

import com.quizgame.backend.ai.dto.GeneratedQuestionDto;

import java.util.List;
import java.util.concurrent.CompletableFuture;

/**
 * Port interface for AI question generation.
 * Decouples the core application from the external AI generation service.
 */
public interface AiQuestionPort {

    /**
     * Asynchronously generates questions for a given category and optional subcategories.
     *
     * @param category      the main category name
     * @param subcategories the subcategories list (may be empty or null)
     * @param count         the number of questions to generate
     * @return CompletableFuture holding list of generated questions with answers
     */
    CompletableFuture<List<GeneratedQuestionDto>> generateQuestions(
            String category,
            List<String> subcategories,
            int count
    );
}
