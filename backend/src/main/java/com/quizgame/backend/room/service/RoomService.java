package com.quizgame.backend.room.service;

import com.quizgame.backend.category.entity.Category;
import com.quizgame.backend.category.repository.CategoryRepository;
import com.quizgame.backend.common.exception.ResourceNotFoundException;
import com.quizgame.backend.document.entity.Document;
import com.quizgame.backend.document.entity.DocumentStatus;
import com.quizgame.backend.document.repository.DocumentRepository;
import com.quizgame.backend.room.dto.CreateRoomRequest;
import com.quizgame.backend.room.dto.RoomDto;
import com.quizgame.backend.room.dto.RoomParticipantDto;
import com.quizgame.backend.room.entity.Room;
import com.quizgame.backend.room.entity.RoomParticipant;
import com.quizgame.backend.room.entity.RoomStatus;
import com.quizgame.backend.room.entity.RoomType;
import com.quizgame.backend.room.repository.RoomRepository;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class RoomService {

	private static final Logger log = LoggerFactory.getLogger(RoomService.class);

	private final RoomRepository roomRepository;
	private final UserRepository userRepository;
	private final CategoryRepository categoryRepository;
	private final DocumentRepository documentRepository;
	private final RoomCodeGenerator roomCodeGenerator;

	public RoomService(RoomRepository roomRepository,
			UserRepository userRepository,
			CategoryRepository categoryRepository,
			DocumentRepository documentRepository,
			RoomCodeGenerator roomCodeGenerator) {
		this.roomRepository = roomRepository;
		this.userRepository = userRepository;
		this.categoryRepository = categoryRepository;
		this.documentRepository = documentRepository;
		this.roomCodeGenerator = roomCodeGenerator;
	}

	@Transactional
	public RoomDto createStandardRoom(UUID hostId, CreateRoomRequest request) {
		User host = findUser(hostId);
		if (roomRepository.isUserInActiveRoom(hostId, RoomStatus.WAITING, RoomStatus.IN_PROGRESS))
			throw new IllegalStateException("You are already in an active room or game");
		if (request.getCategoryId() == null)
			throw new IllegalArgumentException("Category ID is required for standard rooms");

		Category category = categoryRepository.findById(request.getCategoryId())
				.orElseThrow(() -> new ResourceNotFoundException("Category not found"));

		int minPlayers = request.getMinPlayers() != null ? request.getMinPlayers() : 3;
		if (minPlayers < 3)
			throw new IllegalArgumentException("Standard rooms require min_players >= 3");

		Room room = Room.builder()
				.code(roomCodeGenerator.generateUniqueCode(roomRepository))
				.host(host)
				.type(RoomType.STANDARD)
				.status(RoomStatus.WAITING)
				.isPublic(request.getIsPublic() != null ? request.getIsPublic() : true)
				.minPlayers(minPlayers)
				.category(category)
				.participants(new ArrayList<>())
				.build();
		RoomParticipant participant = RoomParticipant.builder()
				.room(room)
				.user(host)
				.isReady(true)
				.build();
		room.getParticipants().add(participant);
		room = roomRepository.save(room);
		log.info("Created standard room {} with code {} by host {}", room.getId(), room.getCode(), hostId);
		return toDto(room);
	}

	@Transactional
	public RoomDto createDocumentRoom(UUID hostId, CreateRoomRequest request, MultipartFile file) {
		User host = findUser(hostId);

		if (roomRepository.isUserInActiveRoom(hostId, RoomStatus.WAITING, RoomStatus.IN_PROGRESS))
			throw new IllegalStateException("You are already in an active room or game");
		if (file == null || file.isEmpty())
			throw new IllegalArgumentException("PDF document file is required for document rooms");
		int minPlayers = request.getMinPlayers() != null ? request.getMinPlayers() : 1;
		if (minPlayers < 1)
			throw new IllegalArgumentException("Document rooms require min_players >= 1");

		Room room = Room.builder()
				.code(roomCodeGenerator.generateUniqueCode(roomRepository))
				.host(host)
				.type(RoomType.DOCUMENT)
				.status(RoomStatus.WAITING)
				.isPublic(request.getIsPublic() != null ? request.getIsPublic() : true)
				.minPlayers(minPlayers)
				.category(null)
				.participants(new ArrayList<>())
				.build();
		RoomParticipant participant = RoomParticipant.builder()
				.room(room)
				.user(host)
				.isReady(true)
				.build();
		room.getParticipants().add(participant);
		room = roomRepository.save(room);

		// Save mock Document record (MinIO storage)
		Document doc = Document.builder()
				.room(room)
				.uploadedBy(host)
				.originalFilename(file.getOriginalFilename())
				.storagePath("mock/storage/" + room.getId() + "_" + file.getOriginalFilename())
				.processingStatus(DocumentStatus.READY) // Instantly READY for next parts to be tested
				.build();
		documentRepository.save(doc);
		log.info("Created document room {} with code {} by host {}", room.getId(), room.getCode(), hostId);
		return toDto(room);
	}

	@Transactional(readOnly = true)
	public Page<RoomDto> getPublicWaitingRooms(Pageable pageable) {
		return roomRepository.findByIsPublicTrueAndStatus(RoomStatus.WAITING, pageable)
				.map(this::toDto);
	}

	@Transactional(readOnly = true)
	public RoomDto getRoomDetails(String code) {
		Room room = roomRepository.findByCode(code)
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));
		return toDto(room);
	}

	@Transactional
	public RoomDto joinRoom(String code, UUID userId) {
		User user = findUser(userId);

		if (roomRepository.isUserInActiveRoom(userId, RoomStatus.WAITING, RoomStatus.IN_PROGRESS))
			throw new IllegalStateException("You are already in an active room or game");
		Room room = roomRepository.findByCode(code)
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));
		if (room.getStatus() != RoomStatus.WAITING)
			throw new IllegalStateException("Room is not in WAITING status");
		if (room.getParticipants().stream().anyMatch(p -> p.getUser().getId().equals(userId)))
			return toDto(room);

		RoomParticipant participant = RoomParticipant.builder()
				.room(room)
				.user(user)
				.isReady(false)
				.build();
		room.getParticipants().add(participant);
		room = roomRepository.save(room);
		log.info("User {} joined room {}", userId, room.getCode());
		return toDto(room);
	}

	@Transactional
	public void leaveRoom(String code, UUID userId) {
		Room room = roomRepository.findByCode(code)
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));

		RoomParticipant participant = room.getParticipants().stream()
				.filter(p -> p.getUser().getId().equals(userId))
				.findFirst()
				.orElseThrow(() -> new ResourceNotFoundException("Participant not found in this room"));

		if (room.getHost().getId().equals(userId)) {
			log.info("Host {} left room {}. Disbanding room.", userId, room.getCode());
			room.setStatus(RoomStatus.DISBANDED);
		} else {
			room.getParticipants().remove(participant);
			log.info("User {} left room {}", userId, room.getCode());

			if (room.getStatus() == RoomStatus.WAITING && room.getParticipants().size() < room.getMinPlayers()) {
				log.info("Player count dropped below minimum ({}) in room {}. Disbanding.", room.getMinPlayers(),
						room.getCode());
				room.setStatus(RoomStatus.DISBANDED);
			}
		}
		roomRepository.save(room);
	}

	@Transactional
	public RoomDto toggleReady(String code, UUID userId) {
		Room room = roomRepository.findByCode(code)
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));
		if (room.getStatus() != RoomStatus.WAITING)
			throw new IllegalStateException("Room is not in WAITING status");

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
		Room room = roomRepository.findByCode(code)
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));

		if (!room.getHost().getId().equals(userId))
			throw new IllegalStateException("Only the host can start the game");
		if (room.getStatus() != RoomStatus.WAITING)
			throw new IllegalStateException("Room is not in WAITING status");
		if (room.getParticipants().size() < room.getMinPlayers())
			throw new IllegalStateException("Not enough players to start. Required minimum is " + room.getMinPlayers());

		boolean allReady = room.getParticipants().stream().allMatch(RoomParticipant::getIsReady);
		if (!allReady)
			throw new IllegalStateException("All players must be ready before starting the game");

		room.setStatus(RoomStatus.IN_PROGRESS);
		room = roomRepository.save(room);
		log.info("Room {} started by host {}", room.getCode(), userId);
		return toDto(room);
	}

	@Transactional
	public void disbandRoom(String code, UUID userId) {
		Room room = roomRepository.findByCode(code)
				.orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + code));

		if (!room.getHost().getId().equals(userId))
			throw new IllegalStateException("Only the host can disband the room");
		if (room.getStatus() != RoomStatus.WAITING && room.getStatus() != RoomStatus.IN_PROGRESS)
			throw new IllegalStateException("Room cannot be disbanded from status " + room.getStatus());
		room.setStatus(RoomStatus.DISBANDED);
		roomRepository.save(room);
		log.info("Room {} manually disbanded by host {}", room.getCode(), userId);
	}

	private User findUser(UUID userId) {
		return userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
	}

	private RoomDto toDto(Room room) {
		return RoomDto.builder()
				.id(room.getId())
				.code(room.getCode())
				.hostId(room.getHost().getId())
				.hostNickname(room.getHost().getNickname())
				.type(room.getType().name())
				.status(room.getStatus().name())
				.isPublic(room.getIsPublic())
				.minPlayers(room.getMinPlayers())
				.playerCount(room.getParticipants() != null ? room.getParticipants().size() : 0)
				.categoryId(room.getCategory() != null ? room.getCategory().getId() : null)
				.categoryName(room.getCategory() != null ? room.getCategory().getName() : null)
				.participants(room.getParticipants() != null ? room.getParticipants().stream()
						.map(this::toParticipantDto)
						.collect(Collectors.toList()) : new ArrayList<>())
				.createdAt(room.getCreatedAt())
				.build();
	}

	private RoomParticipantDto toParticipantDto(RoomParticipant participant) {
		return RoomParticipantDto.builder()
				.userId(participant.getUser().getId())
				.nickname(participant.getUser().getNickname())
				.avatarUrl(participant.getUser().getAvatarUrl())
				.isReady(participant.getIsReady())
				.joinedAt(participant.getJoinedAt())
				.build();
	}
}
