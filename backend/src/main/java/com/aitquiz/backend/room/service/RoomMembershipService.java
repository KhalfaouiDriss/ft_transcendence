package com.aitquiz.backend.room.service;

import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.room.dto.RoomDto;
import com.aitquiz.backend.room.dto.RoomParticipantDto;
import com.aitquiz.backend.room.entity.Room;
import com.aitquiz.backend.room.entity.RoomParticipant;
import com.aitquiz.backend.room.entity.RoomStatus;
import com.aitquiz.backend.room.repository.RoomRepository;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import com.aitquiz.backend.websocket.dto.GameEventType;
import com.aitquiz.backend.websocket.publisher.GameEventPublisher;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Slf4j
public class RoomMembershipService {

    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final RoomGameLifecyclePort gameLifecycle;
    private final GameEventPublisher eventPublisher;
    private final RoomMapper roomMapper;

    public RoomMembershipService(RoomRepository roomRepository,
                                 UserRepository userRepository,
                                 RoomGameLifecyclePort gameLifecycle,
                                 GameEventPublisher eventPublisher,
                                 RoomMapper roomMapper) {
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
        this.gameLifecycle = gameLifecycle;
        this.eventPublisher = eventPublisher;
        this.roomMapper = roomMapper;
    }

    @Transactional
    public RoomDto joinRoom(String code, UUID userId) {
        User user = findUser(userId);
        Room room = findRoom(code);
        ensureWaiting(room);

        if (isParticipant(room, userId))
            return roomMapper.toDto(room);

        removeFromActiveRooms(userId);

        RoomParticipant participant = RoomParticipant.builder()
                .room(room)
                .user(user)
                .isReady(false)
                .build();
        room.getParticipants().add(participant);
        room = roomRepository.save(room);
        log.info("User {} joined room {}", userId, room.getCode());

        RoomDto roomDto = roomMapper.toDto(room);
        RoomParticipantDto participantDto = roomMapper.toParticipantDto(participant, room.getHost().getId());
        eventPublisher.publishRoomState(room.getCode(), GameEventType.PLAYER_JOINED, participantDto);
        publishPublicRoomsUpdate(room);
        return roomDto;
    }

    @Transactional
    public void leaveRoom(String code, UUID userId) {
        Room room = findRoom(code);
        RoomParticipant participant = findParticipant(room, userId, "Participant not found in this room");
        boolean gameInProgress = room.getStatus() == RoomStatus.IN_PROGRESS;
        String roomCode = room.getCode();

        if (isHost(room, userId)) {
            leaveAsHost(room, participant, userId, roomCode, gameInProgress);
        } else {
            leaveAsParticipant(room, participant, userId, roomCode, gameInProgress);
        }

        roomRepository.save(room);
        publishPublicRoomsUpdate(room);
    }

    @Transactional
    public RoomDto toggleReady(String code, UUID userId) {
        Room room = findRoom(code);
        ensureWaiting(room);
        if (isHost(room, userId)) {
            log.debug("Host {} attempted to toggle ready in room {} - host is always ready", userId, room.getCode());
            return roomMapper.toDto(room);
        }

        RoomParticipant participant = findParticipant(room, userId, "User is not a participant in this room");
        participant.setIsReady(!participant.getIsReady());
        roomRepository.save(room);
        log.info("User {} ready status toggled to {} in room {}", userId, participant.getIsReady(), room.getCode());
        return roomMapper.toDto(room);
    }

    public void removeFromActiveRooms(UUID userId) {
        List<Room> activeRooms = roomRepository.findAllActiveRoomsByUserId(
                userId, List.of(RoomStatus.WAITING, RoomStatus.IN_PROGRESS));

        for (Room room : activeRooms) {
            boolean gameInProgress = room.getStatus() == RoomStatus.IN_PROGRESS;
            if (isHost(room, userId)) {
                log.info("Auto-disbanding active room {} for host {}", room.getCode(), userId);
                room.setStatus(RoomStatus.DISBANDED);
                roomRepository.save(room);
                eventPublisher.publishRoomState(room.getCode(), GameEventType.ROOM_DISBANDED, null);
                if (gameInProgress)
                    gameLifecycle.handlePlayerLeft(room.getCode(), userId);
                gameLifecycle.finishGameByRoomCode(room.getCode());
            } else {
                log.info("Auto-removing user {} from active room {}", userId, room.getCode());
                removeParticipant(room, userId);
                if (gameInProgress)
                    gameLifecycle.handlePlayerLeft(room.getCode(), userId);
                if (room.getParticipants().isEmpty() && gameInProgress) {
                    room.setStatus(RoomStatus.DISBANDED);
                    eventPublisher.publishRoomState(room.getCode(), GameEventType.ROOM_DISBANDED, null);
                    gameLifecycle.finishGameByRoomCode(room.getCode());
                }
                roomRepository.save(room);
                eventPublisher.publishRoomState(room.getCode(), GameEventType.PLAYER_LEFT,
                        RoomParticipantDto.builder().id(userId).build());
            }
            publishPublicRoomsUpdate(room);
        }
    }

    private void leaveAsHost(Room room,
                             RoomParticipant participant,
                             UUID userId,
                             String roomCode,
                             boolean gameInProgress) {
        if (gameInProgress && room.getParticipants().size() > 1) {
            room.getParticipants().remove(participant);
            RoomParticipant newHost = room.getParticipants().get(0);
            room.setHost(newHost.getUser());
            log.info("Host {} left in-progress room {}. Reassigned host to {}",
                    userId, room.getCode(), newHost.getUser().getId());
            gameLifecycle.handlePlayerLeft(roomCode, userId);
            publishPlayerLeft(room, participant);
            return;
        }

        log.info("Host {} left room {}. Disbanding room.", userId, room.getCode());
        room.setStatus(RoomStatus.DISBANDED);
        eventPublisher.publishRoomState(room.getCode(), GameEventType.ROOM_DISBANDED, null);
        if (gameInProgress)
            gameLifecycle.handlePlayerLeft(roomCode, userId);
        gameLifecycle.finishGameByRoomCode(roomCode);
    }

    private void leaveAsParticipant(Room room,
                                    RoomParticipant participant,
                                    UUID userId,
                                    String roomCode,
                                    boolean gameInProgress) {
        room.getParticipants().remove(participant);
        log.info("User {} left room {}", userId, room.getCode());
        if (gameInProgress)
            gameLifecycle.handlePlayerLeft(roomCode, userId);
        publishPlayerLeft(room, participant);

        if (room.getParticipants().isEmpty() && gameInProgress) {
            log.info("All players left room {}. Disbanding room and finishing game.", roomCode);
            room.setStatus(RoomStatus.DISBANDED);
            eventPublisher.publishRoomState(roomCode, GameEventType.ROOM_DISBANDED, null);
            gameLifecycle.finishGameByRoomCode(roomCode);
        }
    }

    private User findUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private Room findRoom(String code) {
        return roomRepository.findByCodeIgnoreCase(normalizeRoomCode(code))
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));
    }

    private RoomParticipant findParticipant(Room room, UUID userId, String message) {
        return room.getParticipants().stream()
                .filter(participant -> participant.getUser().getId().equals(userId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException(message));
    }

    private boolean isParticipant(Room room, UUID userId) {
        return room.getParticipants().stream()
                .anyMatch(participant -> participant.getUser().getId().equals(userId));
    }

    private boolean isHost(Room room, UUID userId) {
        return room.getHost().getId().equals(userId);
    }

    private void ensureWaiting(Room room) {
        if (room.getStatus() != RoomStatus.WAITING)
            throw new IllegalStateException("Room is not in WAITING status");
    }

    private void removeParticipant(Room room, UUID userId) {
        room.getParticipants().removeIf(participant -> participant.getUser() != null
                && participant.getUser().getId().equals(userId));
    }

    private void publishPlayerLeft(Room room, RoomParticipant participant) {
        eventPublisher.publishRoomState(room.getCode(), GameEventType.PLAYER_LEFT,
                roomMapper.toParticipantDto(participant, room.getHost().getId()));
    }

    private void publishPublicRoomsUpdate(Room room) {
        if (Boolean.TRUE.equals(room.getIsPublic()))
            eventPublisher.publishPublicRoomsUpdate();
    }

    private String normalizeRoomCode(String code) {
        return code == null ? null : code.trim().toUpperCase(Locale.ROOT);
    }
}
