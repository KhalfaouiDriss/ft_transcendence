package com.quizgame.backend.common.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * Structured error payload returned inside ApiResponse on failure.
 */
@Getter
@AllArgsConstructor
public class ErrorDto {
    private final String code;
    private final String message;
}
