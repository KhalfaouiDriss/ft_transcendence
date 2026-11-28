package com.aitquiz.backend.room.service;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.room.dto.CreateRoomRequest;
import com.aitquiz.backend.room.dto.RoomDto;
import com.aitquiz.backend.room.entity.Room;
import com.aitquiz.backend.room.entity.RoomParticipant;
import com.aitquiz.backend.room.entity.RoomStatus;
import com.aitquiz.backend.room.repository.RoomRepository;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import com.aitquiz.backend.websocket.publisher.GameEventPublisher;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Locale;
import java.util.UUID;

@Service
@Slf4j
public class RoomCreationService {

    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final RoomCodeGenerator roomCodeGenerator;
    private final GameEventPublisher eventPublisher;
    private final RoomMapper roomMapper;
    private final RoomCategoryResolver categoryResolver;
    private final RoomMembershipService roomMembershipService;

    public RoomCreationService(RoomRepository roomRepository,
                               UserRepository userRepository,
                               RoomCodeGenerator roomCodeGenerator,
                               GameEventPublisher eventPublisher,
                               RoomMapper roomMapper,
                               RoomCategoryResolver categoryResolver,
                               RoomMembershipService roomMembershipService) {
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
        this.roomCodeGenerator = roomCodeGenerator;
        this.eventPublisher = eventPublisher;
        this.roomMapper = roomMapper;
        this.categoryResolver = categoryResolver;
        this.roomMembershipService = roomMembershipService;
    }

    @Transactional
    public RoomDto createRoom(UUID hostId, CreateRoomRequest request) {
        User host = userRepository.findById(hostId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        roomMembershipService.removeFromActiveRooms(hostId);

        int maxPlayers = request.getMaxPlayers() != null ? request.getMaxPlayers() : 10;
        if (maxPlayers < 2)
            throw new IllegalArgumentException("Rooms require at least 2 players");

        String roomName = request.getName() != null && !request.getName().isBlank()
                ? request.getName()
                : "Quiz Room";
        boolean isPrivate = Boolean.TRUE.equals(request.getIsPrivate());
        String code = request.getCode() != null && !request.getCode().isBlank()
                ? normalizeRoomCode(request.getCode())
                : roomCodeGenerator.generateUniqueCode(roomRepository);
        int questionCount = request.getQuestionCount() != null ? request.getQuestionCount() : 5;

        Category category = categoryResolver.resolve(request.getCategory());
        validateRootCategory(category);

        if (request.getSubcategory() == null || request.getSubcategory().isBlank())
            throw new IllegalArgumentException("A subcategory is required");

        Category subcategory = categoryResolver.resolve(request.getSubcategory());
        validateSubcategory(category, subcategory);

        Room room = Room.builder()
                .name(roomName)
                .code(code)
                .host(host)
                .status(RoomStatus.WAITING)
                .isPublic(!isPrivate)
                .isPrivate(isPrivate)
                .minPlayers(2)
                .maxPlayers(maxPlayers)
                .questionCount(questionCount)
                .categoryEntity(category)
                .subcategoryEntity(subcategory)
                .participants(new ArrayList<>())
                .build();

        RoomParticipant hostParticipant = RoomParticipant.builder()
                .room(room)
                .user(host)
                .isReady(true)
                .build();
        room.getParticipants().add(hostParticipant);

        room = roomRepository.save(room);
        roomRepository.flush();
        log.info("Created room {} with code {} for name '{}' by host {}",
                room.getId(), room.getCode(), roomName, hostId);

        publishPublicRoomsUpdate(room);
        return roomMapper.toDto(room);
    }

    private void validateRootCategory(Category category) {
        if (category == null || category.getParent() != null)
            throw new IllegalArgumentException("A valid root category is required");
    }

    private void validateSubcategory(Category category, Category subcategory) {
        if (subcategory == null || subcategory.getParent() == null
                || !category.getId().equals(subcategory.getParent().getId())) {
            throw new IllegalArgumentException("Subcategory does not belong to the selected category");
        }
    }

    private void publishPublicRoomsUpdate(Room room) {
        if (Boolean.TRUE.equals(room.getIsPublic()))
            eventPublisher.publishPublicRoomsUpdate();
    }

    private String normalizeRoomCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }
}
