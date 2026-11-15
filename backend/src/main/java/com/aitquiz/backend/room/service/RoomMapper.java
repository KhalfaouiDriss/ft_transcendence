package com.aitquiz.backend.room.service;

import com.aitquiz.backend.room.dto.RoomDto;
import com.aitquiz.backend.room.dto.RoomParticipantDto;
import com.aitquiz.backend.room.entity.Room;
import com.aitquiz.backend.room.entity.RoomParticipant;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class RoomMapper {

	public RoomDto toDto(Room room) {
		boolean isPrivate = room.getIsPrivate();
		String category = room.getCategoryEntity().getName();
		String subcategory = room.getSubcategoryEntity().getName();
		int playersCount = room.getParticipants() != null ? room.getParticipants().size() : 0;
		int maxPlayers = room.getMaxPlayers() != null ? room.getMaxPlayers()
				: (room.getMinPlayers() != null ? room.getMinPlayers() : 10);
		int questionCount = room.getQuestionCount() != null ? room.getQuestionCount() : 5;
		UUID hostId = room.getHost() != null ? room.getHost().getId() : null;

		return RoomDto.builder()
				.id(room.getId())
				.name(room.getName())
				.category(category)
				.subcategory(subcategory)
				.isPrivate(isPrivate)
				.maxPlayers(maxPlayers)
				.currentPlayersCount(playersCount)
				.questionCount(questionCount)
				.hostId(hostId)
				.hostNickname(room.getHost() != null ? room.getHost().getNickname() : null)
				.players(room.getParticipants() != null ? room.getParticipants().stream()
						.map(participant -> toParticipantDto(participant, hostId))
						.collect(Collectors.toList()) : new ArrayList<>())
				.status(room.getStatus() != null ? room.getStatus().getValue() : null)
				.code(room.getCode())
				.createdAt(room.getCreatedAt())
				.build();
	}

	public RoomParticipantDto toParticipantDto(RoomParticipant participant, UUID hostId) {
		boolean isHost = hostId != null && participant.getUser() != null
				&& hostId.equals(participant.getUser().getId());
		return RoomParticipantDto.builder()
				.id(participant.getUser() != null ? participant.getUser().getId() : null)
				.nickname(participant.getUser() != null ? participant.getUser().getNickname() : null)
				.avatarUrl(participant.getUser() != null ? participant.getUser().getAvatarUrl() : null)
				.isReady(participant.getIsReady() != null ? participant.getIsReady() : false)
				.joinedAt(participant.getJoinedAt())
				.score(0)
				.isHost(isHost)
				.build();
	}
}
