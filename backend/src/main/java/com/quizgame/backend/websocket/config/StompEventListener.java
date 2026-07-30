package com.quizgame.backend.websocket.config;

import com.quizgame.backend.room.dto.RoomDto;
import com.quizgame.backend.room.entity.Room;
import com.quizgame.backend.room.entity.RoomStatus;
import com.quizgame.backend.room.repository.RoomRepository;
import com.quizgame.backend.room.service.RoomService;
import com.quizgame.backend.websocket.dto.GameEventType;
import com.quizgame.backend.websocket.publisher.GameEventPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class StompEventListener {

	private static final Logger log = LoggerFactory.getLogger(StompEventListener.class);

	private final RoomService roomService;
	private final RoomRepository roomRepository;
	private final GameEventPublisher eventPublisher;

	public StompEventListener(RoomService roomService,
			RoomRepository roomRepository,
			GameEventPublisher eventPublisher) {
		this.roomService = roomService;
		this.roomRepository = roomRepository;
		this.eventPublisher = eventPublisher;
	}

	@EventListener
	public void handleSessionConnect(SessionConnectEvent event) {
		StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
		Principal user = accessor.getUser();
		if (user != null)
			log.info("STOMP session connected for user: {} (Session ID: {})", user.getName(), accessor.getSessionId());
	}

	@EventListener
	public void handleSessionDisconnect(SessionDisconnectEvent event) {
		StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
		Principal user = accessor.getUser();

		if (user != null && user.getName() != null) {
			try {
				UUID userId = UUID.fromString(user.getName());
				log.info("STOMP session disconnected for user: {}", userId);

				// Handle room disconnect cleanup
				Optional<Room> activeRoom = roomRepository.findActiveRoomByUserId(
						userId, List.of(RoomStatus.WAITING, RoomStatus.IN_PROGRESS));

				if (activeRoom.isPresent()) {
					Room room = activeRoom.get();
					String roomCode = room.getCode();

					if (room.getStatus() == RoomStatus.WAITING) {
						log.info("Removing disconnected user {} from WAITING room {}", userId, roomCode);
						roomService.leaveRoom(roomCode, userId);

						RoomDto updatedRoom = roomService.getRoomDetails(roomCode);
						if ("DISBANDED".equalsIgnoreCase(updatedRoom.getStatus())) {
							eventPublisher.publishRoomState(roomCode, GameEventType.ROOM_DISBANDED, updatedRoom);
						} else {
							eventPublisher.publishRoomState(roomCode, GameEventType.PLAYER_LEFT, updatedRoom);
						}
					}
				}
			} catch (Exception e) {
				log.error("Error handling STOMP disconnect event: {}", e.getMessage());
			}
		}
	}
}
