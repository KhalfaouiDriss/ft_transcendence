package com.aitquiz.backend.ai.dto;

public record GeneratedAnswerDto(
        String content,

        boolean isCorrect
) {
}
