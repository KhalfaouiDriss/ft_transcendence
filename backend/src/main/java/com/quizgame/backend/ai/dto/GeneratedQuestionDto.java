package com.quizgame.backend.ai.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "Generated question payload from AI service")
public record GeneratedQuestionDto(
        @Schema(description = "Question content", example = "What is the capital of France?")
        String content,

        @Schema(description = "List of answer choices")
        List<GeneratedAnswerDto> answers
) {
}
