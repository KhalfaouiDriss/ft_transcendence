package com.quizgame.backend.room.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateRoomRequest {

	@NotBlank(message = "Topic is required for rooms")
	private String topic;

	@Min(value = 1, message = "Minimum players must be at least 1")
	@Builder.Default
	private Integer minPlayers = 3;

	@Builder.Default
	private Boolean isPublic = true;
}
