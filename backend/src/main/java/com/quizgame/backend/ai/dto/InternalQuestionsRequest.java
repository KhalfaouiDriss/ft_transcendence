package com.quizgame.backend.ai.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

@Schema(description = "Payload for submitting AI generated questions for a room")
public record InternalQuestionsRequest(
        @NotNull(message = "Questions list cannot be null")
        @NotEmpty(message = "Questions list cannot be empty")
        @Schema(description = "Generated questions list")
        List<GeneratedQuestionDto> questions
) {
}
