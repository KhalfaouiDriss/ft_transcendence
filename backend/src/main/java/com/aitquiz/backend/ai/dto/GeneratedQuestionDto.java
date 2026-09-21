package com.aitquiz.backend.ai.dto;

import java.util.List;

public record GeneratedQuestionDto(
        String content,

        List<GeneratedAnswerDto> answers
) {
}
