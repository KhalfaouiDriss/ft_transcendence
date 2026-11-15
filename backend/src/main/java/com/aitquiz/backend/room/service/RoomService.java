package com.aitquiz.backend.room.service;

import com.aitquiz.backend.room.dto.CreateRoomRequest;
import com.aitquiz.backend.room.dto.RoomDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * Public application facade for room use cases.
 *
 * <p>The individual use cases own their transaction boundaries and domain
 * rules. Keeping this class as the stable entry point means controllers and
 * WebSocket handlers do not need to know how room responsibilities are split.</p>
 */
@Service
public class RoomService {

    private final RoomCreationService roomCreationService;
    private final RoomQueryService roomQueryService;
    private final RoomMembershipService roomMembershipService;
    private final RoomGameService roomGameService;

    @Autowired
    public RoomService(RoomCreationService roomCreationService,
                       RoomQueryService roomQueryService,
                       RoomMembershipService roomMembershipService,
                       RoomGameService roomGameService) {
        this.roomCreationService = roomCreationService;
        this.roomQueryService = roomQueryService;
        this.roomMembershipService = roomMembershipService;
        this.roomGameService = roomGameService;
    }

    public RoomDto createRoom(UUID hostId, CreateRoomRequest request) {
        return roomCreationService.createRoom(hostId, request);
    }

    public Page<RoomDto> getPublicWaitingRooms(Pageable pageable) {
        return roomQueryService.getPublicWaitingRooms(pageable);
    }

    public RoomDto getRoomDetails(String code) {
        return roomQueryService.getRoomDetails(code);
    }

    public boolean roomExists(String code) {
        return roomQueryService.roomExists(code);
    }

    public RoomDto getActiveRoom(UUID userId) {
        return roomQueryService.getActiveRoom(userId);
    }

    public RoomDto joinRoom(String code, UUID userId) {
        return roomMembershipService.joinRoom(code, userId);
    }

    public void leaveRoom(String code, UUID userId) {
        roomMembershipService.leaveRoom(code, userId);
    }

    public RoomDto toggleReady(String code, UUID userId) {
        return roomMembershipService.toggleReady(code, userId);
    }

    public RoomDto startRoom(String code, UUID userId) {
        return roomGameService.startRoom(code, userId);
    }

    public void disbandRoom(String code, UUID userId) {
        roomGameService.disbandRoom(code, userId);
    }
}
