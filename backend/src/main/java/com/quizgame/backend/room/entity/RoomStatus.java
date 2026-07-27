package com.quizgame.backend.room.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum RoomStatus {
	WAITING("waiting"),
	IN_PROGRESS("in_game"),
	FINISHED("finished"),
	DISBANDED("disbanded");

	private final String value;

	RoomStatus(String value) {
		this.value = value;
	}

	@JsonValue
	public String getValue() {
		return value;
	}

	@JsonCreator
	public static RoomStatus fromValue(String value) {
		if (value == null)
			return null;
		for (RoomStatus status : RoomStatus.values()) {
			if (status.value.equalsIgnoreCase(value) || status.name().equalsIgnoreCase(value))
				return status;
		}
		throw new IllegalArgumentException("Unknown RoomStatus: " + value);
	}
}
