package com.aitquiz.backend.ai.port;

import com.aitquiz.backend.ai.dto.GeneratedQuestionDto;

import java.util.List;

/**
 * Port interface for AI question generation.
 * Decouples the core application from the external AI generation service.
 */
public interface AiQuestionPort {

    /**
     * Generates questions for a given category and subcategories.
     *
     * @param category      the main category name
     * @param subcategories the subcategories list
     * @param count         the number of questions to generate
     * @param history       questions from the latest game with the same category and subcategory
     * @return list of generated questions with answers
     */
    List<GeneratedQuestionDto> generateQuestions(
            String category,
            List<String> subcategories,
            int count,
            List<String> history
    );
}
