package com.quizgame.backend.common.exception;

/**
 * Thrown when a resource violates a uniqueness constraint (e.g. duplicate email or nickname).
 */
public class DuplicateResourceException extends RuntimeException {
    public DuplicateResourceException(String message) {
        super(message);
    }
}
