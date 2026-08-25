package com.quizgame.backend.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Current HTTP session authentication status")
public record AuthSessionResponse(
		@Schema(description = "Whether the request has an authenticated application session")
		boolean authenticated
) {
}
