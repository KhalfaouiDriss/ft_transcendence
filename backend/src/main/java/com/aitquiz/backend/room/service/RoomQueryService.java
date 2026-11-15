package com.aitquiz.backend.room.service;

import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.room.dto.RoomDto;
import com.aitquiz.backend.room.entity.Room;
import com.aitquiz.backend.room.entity.RoomStatus;
import com.aitquiz.backend.room.repository.RoomRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class RoomQueryService {

    private final RoomRepository roomRepository;
    private final RoomMapper roomMapper;

    public RoomQueryService(RoomRepository roomRepository, RoomMapper roomMapper) {
        this.roomRepository = roomRepository;
        this.roomMapper = roomMapper;
    }

    @Transactional(readOnly = true)
    public Page<RoomDto> getPublicWaitingRooms(Pageable pageable) {
        return roomRepository.findByIsPublicTrueAndStatus(RoomStatus.WAITING, pageable)
                .map(roomMapper::toDto);
    }

    @Transactional(readOnly = true)
    public RoomDto getRoomDetails(String code) {
        return roomMapper.toDto(findRoom(code));
    }

    @Transactional(readOnly = true)
    public boolean roomExists(String code) {
        return roomRepository.existsByCodeIgnoreCase(normalizeRoomCode(code));
    }

    @Transactional(readOnly = true)
    public RoomDto getActiveRoom(UUID userId) {
        return roomRepository.findActiveRoomByUserId(userId,
                        List.of(RoomStatus.WAITING, RoomStatus.IN_PROGRESS))
                .map(roomMapper::toDto)
                .orElse(null);
    }

    private Room findRoom(String code) {
        return roomRepository.findByCodeIgnoreCase(normalizeRoomCode(code))
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));
    }

    private String normalizeRoomCode(String code) {
        return code == null ? null : code.trim().toUpperCase(Locale.ROOT);
    }
}
