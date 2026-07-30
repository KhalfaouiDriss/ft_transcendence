package com.quizgame.backend.room.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomParticipantDto {
	private UUID id;
	private String nickname;
	private String avatarUrl;

	@JsonProperty("isReady")
	private boolean isReady;

	private LocalDateTime joinedAt;

	@Builder.Default
	private int score = 0;

	@JsonProperty("isHost")
	private boolean isHost;

	@JsonProperty("isReady")
	public boolean getIsReady() {
		return isReady;
	}

	@JsonProperty("isReady")
	public void setIsReady(boolean isReady) {
		this.isReady = isReady;
	}
}
