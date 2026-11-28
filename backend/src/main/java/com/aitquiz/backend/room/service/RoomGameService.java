package com.aitquiz.backend.room.service;

import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.room.dto.RoomDto;
import com.aitquiz.backend.room.entity.Room;
import com.aitquiz.backend.room.entity.RoomParticipant;
import com.aitquiz.backend.room.entity.RoomStatus;
import com.aitquiz.backend.room.repository.RoomRepository;
import com.aitquiz.backend.websocket.dto.GameEventType;
import com.aitquiz.backend.websocket.publisher.GameEventPublisher;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
@Slf4j
public class RoomGameService {

    private final RoomRepository roomRepository;
    private final RoomGameLifecyclePort gameLifecycle;
    private final GameEventPublisher eventPublisher;
    private final RoomMapper roomMapper;

    public RoomGameService(RoomRepository roomRepository,
                            RoomGameLifecyclePort gameLifecycle,
                            GameEventPublisher eventPublisher,
                            RoomMapper roomMapper) {
        this.roomRepository = roomRepository;
        this.gameLifecycle = gameLifecycle;
        this.eventPublisher = eventPublisher;
        this.roomMapper = roomMapper;
    }

    @Transactional
    public RoomDto startRoom(String code, UUID userId) {
        Room room = findRoom(code);
        if (!room.getHost().getId().equals(userId))
            throw new IllegalStateException("Only the host can start the game");
        if (room.getStatus() == RoomStatus.IN_PROGRESS)
            return roomMapper.toDto(room);
        if (room.getStatus() != RoomStatus.WAITING)
            throw new IllegalStateException("Room is not in WAITING status");
        int requiredPlayers = Math.max(2, room.getMinPlayers() != null ? room.getMinPlayers() : 2);
        if (room.getParticipants().size() < requiredPlayers)
            throw new IllegalStateException("Not enough players to start. Required minimum is " + requiredPlayers);
        if (!room.getParticipants().stream().allMatch(RoomParticipant::getIsReady))
            throw new IllegalStateException("All players must be ready before starting the game");

        room.setStatus(RoomStatus.IN_PROGRESS);
        room = roomRepository.save(room);
        gameLifecycle.createGameForRoom(room);
        log.info("Room {} started by host {}", room.getCode(), userId);
        publishPublicRoomsUpdate(room);
        return roomMapper.toDto(room);
    }

    @Transactional
    public void disbandRoom(String code, UUID userId) {
        Room room = findRoom(code);
        if (!room.getHost().getId().equals(userId))
            throw new IllegalStateException("Only the host can disband the room");
        if (room.getStatus() != RoomStatus.WAITING && room.getStatus() != RoomStatus.IN_PROGRESS)
            throw new IllegalStateException("Room cannot be disbanded from status " + room.getStatus());

        room.setStatus(RoomStatus.DISBANDED);
        roomRepository.save(room);
        log.info("Room {} disbanded by host {}", code, userId);
        eventPublisher.publishRoomState(room.getCode(), GameEventType.ROOM_DISBANDED, null);
        gameLifecycle.finishGameByRoomCode(room.getCode());
        publishPublicRoomsUpdate(room);
    }

    private Room findRoom(String code) {
        return roomRepository.findByCodeIgnoreCase(normalizeRoomCode(code))
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));
    }

    private void publishPublicRoomsUpdate(Room room) {
        if (Boolean.TRUE.equals(room.getIsPublic()))
            eventPublisher.publishPublicRoomsUpdate();
    }

    private String normalizeRoomCode(String code) {
        return code == null ? null : code.trim().toUpperCase(Locale.ROOT);
    }
}
