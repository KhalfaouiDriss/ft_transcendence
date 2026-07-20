package com.quizgame.backend.room.dto;

import jakarta.validation.constraints.Min;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateRoomRequest {

	private Long categoryId;

	@Min(value = 1, message = "Minimum players must be at least 1")
	@Builder.Default
	private Integer minPlayers = 3;

	@Builder.Default
	private Boolean isPublic = true;
}
