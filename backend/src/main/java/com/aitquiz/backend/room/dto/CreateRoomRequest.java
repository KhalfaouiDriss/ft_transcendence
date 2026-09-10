package com.aitquiz.backend.room.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateRoomRequest {

	private String name;
	@NotBlank(message = "Category is required")
	private String category;

	@NotBlank(message = "Subcategory is required")
	private String subcategory;

	@JsonProperty("isPrivate")
	private Boolean isPrivate;

	private String code;
	private Integer maxPlayers;
	private Integer questionCount;

	@JsonProperty("isPrivate")
	public Boolean getIsPrivate() {
		return isPrivate;
	}

	@JsonProperty("isPrivate")
	public void setIsPrivate(Boolean isPrivate) {
		this.isPrivate = isPrivate;
	}
}
