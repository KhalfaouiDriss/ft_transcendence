package com.quizgame.backend.ai.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Generated answer choice from AI service")
public record GeneratedAnswerDto(
        @Schema(description = "Answer content option", example = "Paris")
        String content,

        @Schema(description = "Flag indicating whether this answer is correct", example = "true")
        boolean isCorrect
) {
}
