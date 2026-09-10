package com.aitquiz.backend.room.service;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.category.repository.CategoryRepository;
import com.aitquiz.backend.common.exception.ResourceNotFoundException;

import com.aitquiz.backend.room.dto.CreateRoomRequest;
import com.aitquiz.backend.room.dto.RoomDto;
import com.aitquiz.backend.room.dto.RoomParticipantDto;
import com.aitquiz.backend.room.entity.Room;
import com.aitquiz.backend.room.entity.RoomParticipant;
import com.aitquiz.backend.room.entity.RoomStatus;
import com.aitquiz.backend.room.repository.RoomRepository;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import com.aitquiz.backend.websocket.publisher.GameEventPublisher;
import com.aitquiz.backend.websocket.dto.GameEventType;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Slf4j
public class RoomService {


	private final RoomRepository roomRepository;
	private final UserRepository userRepository;
	private final CategoryRepository categoryRepository;
	private final RoomCodeGenerator roomCodeGenerator;
	private final com.aitquiz.backend.game.service.GameService gameService;
	private final GameEventPublisher eventPublisher;

	public RoomService(RoomRepository roomRepository,
					   UserRepository userRepository,
					   CategoryRepository categoryRepository,
					   RoomCodeGenerator roomCodeGenerator,
					   com.aitquiz.backend.game.service.GameService gameService,
					   GameEventPublisher eventPublisher) {
		this.roomRepository = roomRepository;
		this.userRepository = userRepository;
		this.categoryRepository = categoryRepository;
		this.roomCodeGenerator = roomCodeGenerator;
		this.gameService = gameService;
		this.eventPublisher = eventPublisher;
	}

	@Transactional
	public RoomDto createRoom(UUID hostId, CreateRoomRequest request) {
		User host = findUser(hostId);
		leaveOrDisbandActiveRooms(hostId);

		int maxPlayers = request.getMaxPlayers() != null ? request.getMaxPlayers() : 10;
		if (maxPlayers < 2)
			throw new IllegalArgumentException("Rooms require at least 2 players");

		String roomName = request.getName() != null && !request.getName().isBlank() ? request.getName() : "Quiz Room";
		Boolean isPrivate = Boolean.TRUE.equals(request.getIsPrivate());
		Boolean isPublic = !isPrivate;
		String code = (request.getCode() != null && !request.getCode().isBlank()) ? normalizeRoomCode(request.getCode())
				: roomCodeGenerator.generateUniqueCode(roomRepository);
		int questionCount = request.getQuestionCount() != null ? request.getQuestionCount() : 5;

		Category categoryEntity = resolveCategory(request.getCategory());
		if (categoryEntity == null || categoryEntity.getParent() != null)
			throw new IllegalArgumentException("A valid root category is required");

		if (request.getSubcategory() == null || request.getSubcategory().isBlank())
			throw new IllegalArgumentException("A subcategory is required");

		Category subcategoryEntity = resolveCategory(request.getSubcategory());
		if (subcategoryEntity == null || subcategoryEntity.getParent() == null
				|| !categoryEntity.getId().equals(subcategoryEntity.getParent().getId())) {
			throw new IllegalArgumentException("Subcategory does not belong to the selected category");
		}

		Room room = Room.builder()
				.name(roomName)
				.code(code)
				.host(host)
				.status(RoomStatus.WAITING)
				.isPublic(isPublic)
				.isPrivate(isPrivate)
				.minPlayers(2)
				.maxPlayers(maxPlayers)
				.questionCount(questionCount)
				.categoryEntity(categoryEntity)
				.subcategoryEntity(subcategoryEntity)
				.participants(new ArrayList<>())
				.build();
		RoomParticipant participant = RoomParticipant.builder()
				.room(room)
				.user(host)
				.isReady(true)
				.build();
		room.getParticipants().add(participant);
		room = roomRepository.save(room);
		roomRepository.flush();
		log.info("Created room {} with code {} for name '{}' by host {}", room.getId(), room.getCode(),
				roomName, hostId);
		if (Boolean.TRUE.equals(room.getIsPublic()))
			eventPublisher.publishPublicRoomsUpdate();
		return toDto(room);
	}

	@Transactional(readOnly = true)
	public Page<RoomDto> getPublicWaitingRooms(Pageable pageable) {
		return roomRepository.findByIsPublicTrueAndStatus(RoomStatus.WAITING, pageable)
				.map(this::toDto);
	}

	@Transactional(readOnly = true)
	public RoomDto getRoomDetails(String code) {
		Room room = roomRepository.findByCodeIgnoreCase(normalizeRoomCode(code))
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));
		return toDto(room);
	}

	@Transactional(readOnly = true)
	public boolean roomExists(String code) {
		return roomRepository.existsByCodeIgnoreCase(normalizeRoomCode(code));
	}

	@Transactional(readOnly = true)
	public RoomDto getActiveRoom(UUID userId) {
		return roomRepository.findActiveRoomByUserId(userId, List.of(RoomStatus.WAITING, RoomStatus.IN_PROGRESS))
				.map(this::toDto)
				.orElse(null);
	}

	@Transactional
	public RoomDto joinRoom(String code, UUID userId) {
		User user = findUser(userId);

		Room room = roomRepository.findByCodeIgnoreCase(normalizeRoomCode(code))
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));
		if (room.getStatus() != RoomStatus.WAITING)
			throw new IllegalStateException("Room is not in WAITING status");
		if (room.getParticipants().stream().anyMatch(p -> p.getUser().getId().equals(userId)))
			return toDto(room);

		leaveOrDisbandActiveRooms(userId);

		RoomParticipant participant = RoomParticipant.builder()
				.room(room)
				.user(user)
				.isReady(false)
				.build();
		room.getParticipants().add(participant);
		room = roomRepository.save(room);
		log.info("User {} joined room {}", userId, room.getCode());

		RoomDto roomDto = toDto(room);
		RoomParticipantDto participantDto = toParticipantDto(participant, room.getHost().getId());
		eventPublisher.publishRoomState(room.getCode(), GameEventType.PLAYER_JOINED, participantDto);
		if (Boolean.TRUE.equals(room.getIsPublic()))
			eventPublisher.publishPublicRoomsUpdate();
		return roomDto;
	}

	@Transactional
	public void leaveRoom(String code, UUID userId) {
		Room room = roomRepository.findByCodeIgnoreCase(normalizeRoomCode(code))
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));

		RoomParticipant participant = room.getParticipants().stream()
				.filter(p -> p.getUser().getId().equals(userId))
				.findFirst()
				.orElseThrow(() -> new ResourceNotFoundException("Participant not found in this room"));

		boolean isGameInProgress = room.getStatus() == RoomStatus.IN_PROGRESS;
		String roomCode = room.getCode();

		if (room.getHost().getId().equals(userId)) {
			if (isGameInProgress && room.getParticipants().size() > 1) {
				room.getParticipants().remove(participant);
				RoomParticipant newHostParticipant = room.getParticipants().get(0);
				room.setHost(newHostParticipant.getUser());
				log.info("Host {} left in-progress room {}. Reassigned host to {}", userId, room.getCode(), newHostParticipant.getUser().getId());

				if (gameService != null) {
					gameService.handlePlayerLeft(roomCode, userId);
				}

				RoomParticipantDto participantDto = toParticipantDto(participant, room.getHost().getId());
				eventPublisher.publishRoomState(room.getCode(), GameEventType.PLAYER_LEFT, participantDto);
			} else {
				log.info("Host {} left room {}. Disbanding room.", userId, room.getCode());
				room.setStatus(RoomStatus.DISBANDED);
				eventPublisher.publishRoomState(room.getCode(), GameEventType.ROOM_DISBANDED, null);
				if (gameService != null) {
					if (isGameInProgress) gameService.handlePlayerLeft(roomCode, userId);
					gameService.finishGameByRoomCode(roomCode);
				}
			}
		} else {
			room.getParticipants().remove(participant);
			log.info("User {} left room {}", userId, room.getCode());

			if (isGameInProgress && gameService != null)
				gameService.handlePlayerLeft(roomCode, userId);

			RoomParticipantDto participantDto = toParticipantDto(participant, room.getHost().getId());
			eventPublisher.publishRoomState(room.getCode(), GameEventType.PLAYER_LEFT, participantDto);

			if (room.getParticipants().isEmpty() && isGameInProgress) {
				log.info("All players left room {}. Disbanding room and finishing game.", room.getCode());
				room.setStatus(RoomStatus.DISBANDED);
				eventPublisher.publishRoomState(room.getCode(), GameEventType.ROOM_DISBANDED, null);
				if (gameService != null) gameService.finishGameByRoomCode(roomCode);
			}
		}
		roomRepository.save(room);
		if (Boolean.TRUE.equals(room.getIsPublic()))
			eventPublisher.publishPublicRoomsUpdate();
	}

	@Transactional
	public RoomDto toggleReady(String code, UUID userId) {
		Room room = roomRepository.findByCodeIgnoreCase(normalizeRoomCode(code))
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));
		if (room.getStatus() != RoomStatus.WAITING)
			throw new IllegalStateException("Room is not in WAITING status");
		if (room.getHost().getId().equals(userId)) {
			log.debug("Host {} attempted to toggle ready in room {} — host is always ready", userId, room.getCode());
			return toDto(room);
		}

		RoomParticipant participant = room.getParticipants().stream()
				.filter(p -> p.getUser().getId().equals(userId))
				.findFirst()
				.orElseThrow(() -> new ResourceNotFoundException("User is not a participant in this room"));
		participant.setIsReady(!participant.getIsReady());
		roomRepository.save(room);

		log.info("User {} ready status toggled to {} in room {}", userId, participant.getIsReady(), room.getCode());
		return toDto(room);
	}

	@Transactional
	public RoomDto startRoom(String code, UUID userId) {
		Room room = roomRepository.findByCodeIgnoreCase(normalizeRoomCode(code))
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));

		if (!room.getHost().getId().equals(userId))
			throw new IllegalStateException("Only the host can start the game");
		if (room.getStatus() == RoomStatus.IN_PROGRESS)
			return toDto(room);
		if (room.getStatus() != RoomStatus.WAITING)
			throw new IllegalStateException("Room is not in WAITING status");
		if (room.getParticipants().size() < room.getMinPlayers())
			throw new IllegalStateException("Not enough players to start. Required minimum is " + room.getMinPlayers());

		boolean allReady = room.getParticipants().stream().allMatch(RoomParticipant::getIsReady);
		if (!allReady)
			throw new IllegalStateException("All players must be ready before starting the game");

		room.setStatus(RoomStatus.IN_PROGRESS);
		room = roomRepository.save(room);
		gameService.createGameForRoom(room);
		log.info("Room {} started by host {}", room.getCode(), userId);
		if (Boolean.TRUE.equals(room.getIsPublic()))
			eventPublisher.publishPublicRoomsUpdate();
		return toDto(room);
	}

	@Transactional
	public void disbandRoom(String code, UUID userId) {
		Room room = roomRepository.findByCodeIgnoreCase(normalizeRoomCode(code))
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));

		if (!room.getHost().getId().equals(userId))
			throw new IllegalStateException("Only the host can disband the room");
		if (room.getStatus() != RoomStatus.WAITING && room.getStatus() != RoomStatus.IN_PROGRESS)
			throw new IllegalStateException("Room cannot be disbanded from status " + room.getStatus());
		room.setStatus(RoomStatus.DISBANDED);
		roomRepository.save(room);
		log.info("Room {} disbanded by host {}", code, userId);

		eventPublisher.publishRoomState(room.getCode(), GameEventType.ROOM_DISBANDED, null);
		if (gameService != null) gameService.finishGameByRoomCode(room.getCode());
		if (Boolean.TRUE.equals(room.getIsPublic()))
			eventPublisher.publishPublicRoomsUpdate();
	}

	private User findUser(UUID userId) {
		return userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
	}

	private Category resolveCategory(String value) {
		if (value == null || value.isBlank())
			return null;

		String cleanValue = value.trim();
		String slugValue = cleanValue.toLowerCase().replace(" ", "-");
		return categoryRepository
				.findBySlugIgnoreCaseOrNameIgnoreCase(cleanValue, cleanValue)
				.or(() -> categoryRepository.findBySlugIgnoreCaseOrNameIgnoreCase(slugValue, slugValue))
				.or(() -> categoryRepository.findAll().stream()
						.filter(category -> category.getName().equalsIgnoreCase(cleanValue)
								|| category.getSlug().equalsIgnoreCase(slugValue)
								|| category.getName().toLowerCase().contains(cleanValue.toLowerCase())
								|| cleanValue.toLowerCase().contains(category.getName().toLowerCase()))
						.findFirst())
				.orElse(null);
	}

	private String normalizeRoomCode(String code) {
		return code == null ? null : code.trim().toUpperCase(java.util.Locale.ROOT);
	}

	private RoomDto toDto(Room room) {
		boolean isPrivate = room.getIsPrivate() != null ? room.getIsPrivate()
				: (room.getIsPublic() != null ? !room.getIsPublic() : false);
		String cat = room.getCategoryEntity() != null ? room.getCategoryEntity().getName() : null;
		String subcategory = room.getSubcategoryEntity().getName();
		int playersCount = room.getParticipants() != null ? room.getParticipants().size() : 0;
		int maxPlayers = room.getMaxPlayers() != null ? room.getMaxPlayers()
				: (room.getMinPlayers() != null ? room.getMinPlayers() : 10);
		int qCount = room.getQuestionCount() != null ? room.getQuestionCount() : 5;

		UUID hostId = (room.getHost() != null) ? room.getHost().getId() : null;

		return RoomDto.builder()
				.id(room.getId())
				.name(room.getName())
				.category(cat)
				.subcategory(subcategory)
				.isPrivate(isPrivate)
				.maxPlayers(maxPlayers)
				.currentPlayersCount(playersCount)
				.questionCount(qCount)
				.hostId(hostId)
				.hostNickname(room.getHost() != null ? room.getHost().getNickname() : null)
				.players(room.getParticipants() != null ? room.getParticipants().stream()
						.map(p -> toParticipantDto(p, hostId))
						.collect(Collectors.toList()) : new ArrayList<>())
				.status(room.getStatus() != null ? room.getStatus().getValue() : null)
				.code(room.getCode())
				.createdAt(room.getCreatedAt())
				.build();
	}

	private RoomParticipantDto toParticipantDto(RoomParticipant participant, UUID hostId) {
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

	private void leaveOrDisbandActiveRooms(UUID userId) {
		List<Room> activeRooms = roomRepository.findAllActiveRoomsByUserId(
				userId, List.of(RoomStatus.WAITING, RoomStatus.IN_PROGRESS));

		for (Room room : activeRooms) {
			boolean isGameInProgress = room.getStatus() == RoomStatus.IN_PROGRESS;
			if (room.getHost() != null && room.getHost().getId().equals(userId)) {
				log.info("Auto-disbanding active room {} for host {}", room.getCode(), userId);
				room.setStatus(RoomStatus.DISBANDED);
				roomRepository.save(room);
				eventPublisher.publishRoomState(room.getCode(), GameEventType.ROOM_DISBANDED, null);
				if (gameService != null) {
					if (isGameInProgress) gameService.handlePlayerLeft(room.getCode(), userId);
					gameService.finishGameByRoomCode(room.getCode());
				}
			} else {
				log.info("Auto-removing user {} from active room {}", userId, room.getCode());
				if (room.getParticipants() != null)
					room.getParticipants().removeIf(p -> p.getUser() != null && p.getUser().getId().equals(userId));

				if (isGameInProgress && gameService != null) {
					gameService.handlePlayerLeft(room.getCode(), userId);
				}

				if (room.getParticipants() != null && room.getParticipants().isEmpty() && isGameInProgress) {
					room.setStatus(RoomStatus.DISBANDED);
					eventPublisher.publishRoomState(room.getCode(), GameEventType.ROOM_DISBANDED, null);
					if (gameService != null) gameService.finishGameByRoomCode(room.getCode());
				}

				roomRepository.save(room);
				RoomParticipantDto pDto = RoomParticipantDto.builder().id(userId).build();
				eventPublisher.publishRoomState(room.getCode(), GameEventType.PLAYER_LEFT, pDto);
			}
			if (Boolean.TRUE.equals(room.getIsPublic()))
				eventPublisher.publishPublicRoomsUpdate();
		}
	}
}
