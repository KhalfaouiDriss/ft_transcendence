package com.quizgame.backend.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class LogoutRequest {

    @Schema(description = "Optional refresh token to revoke if not provided in HttpOnly cookie", example = "550e8400-e29b-41d4-a716-446655440000")
    private String refreshToken;

    public LogoutRequest() {
    }

    public LogoutRequest(String refreshToken) {
        this.refreshToken = refreshToken;
    }

    public String getRefreshToken() {
        return refreshToken;
    }

    public void setRefreshToken(String refreshToken) {
        this.refreshToken = refreshToken;
    }
}
