package com.quizgame.backend.websocket.config;

import com.quizgame.backend.room.dto.RoomDto;
import com.quizgame.backend.room.entity.Room;
import com.quizgame.backend.room.entity.RoomStatus;
import com.quizgame.backend.room.repository.RoomRepository;
import com.quizgame.backend.room.service.RoomService;
import com.quizgame.backend.websocket.dto.GameEventType;
import com.quizgame.backend.websocket.publisher.GameEventPublisher;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ScheduledFuture;

@Component
@Slf4j
public class StompEventListener {


	private static final int DISCONNECT_GRACE_PERIOD_SECONDS = 5;

	private final RoomService roomService;
	private final RoomRepository roomRepository;
	private final GameEventPublisher eventPublisher;
	private final ThreadPoolTaskScheduler gameScheduler;
	private final Map<UUID, ScheduledFuture<?>> pendingDisconnects = new ConcurrentHashMap<>();
	private final Map<UUID, Set<String>> activeSessionsByUser = new ConcurrentHashMap<>();

	public StompEventListener(RoomService roomService,
			RoomRepository roomRepository,
			GameEventPublisher eventPublisher,
			ThreadPoolTaskScheduler gameScheduler) {
		this.roomService = roomService;
		this.roomRepository = roomRepository;
		this.eventPublisher = eventPublisher;
		this.gameScheduler = gameScheduler;
	}

	@EventListener
	public void handleSessionConnect(SessionConnectEvent event) {
		StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
		Principal user = accessor.getUser();
		if (user != null) {
			log.info("STOMP session connected for user: {} (Session ID: {})", user.getName(), accessor.getSessionId());

			try {
				UUID userId = UUID.fromString(user.getName());
				String sessionId = accessor.getSessionId();
				if (sessionId != null) {
					activeSessionsByUser.computeIfAbsent(userId, ignored -> ConcurrentHashMap.newKeySet()).add(sessionId);
				}
				ScheduledFuture<?> pending = pendingDisconnects.remove(userId);
				if (pending != null && !pending.isDone()) {
					pending.cancel(false);
					log.info("Cancelled pending disconnect cleanup for user {} (page refresh detected)", userId);
				}
			} catch (IllegalArgumentException ignored) {
				// Not a UUID principal — skip
			}
		}
	}

	@EventListener
	public void handleSessionDisconnect(SessionDisconnectEvent event) {
		StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
		Principal user = accessor.getUser();

		if (user != null && user.getName() != null) {
			try {
				UUID userId = UUID.fromString(user.getName());
				String sessionId = accessor.getSessionId();
				Set<String> activeSessions = activeSessionsByUser.get(userId);
				if (activeSessions != null && sessionId != null) {
					activeSessions.remove(sessionId);
					if (activeSessions.isEmpty()) {
						activeSessionsByUser.remove(userId, activeSessions);
					}
				}
				log.info("STOMP session disconnected for user: {}", userId);

				// A user can have multiple tabs open. Only schedule cleanup after the
				// last authenticated STOMP session has disconnected.
				if (activeSessionsByUser.containsKey(userId)) {
					return;
				}

				Optional<Room> activeRoom = roomRepository.findActiveRoomByUserId(
						userId, List.of(RoomStatus.WAITING, RoomStatus.IN_PROGRESS));

				if (activeRoom.isPresent()) {
					Room room = activeRoom.get();
					String roomCode = room.getCode();

					if (room.getStatus() == RoomStatus.WAITING) {
						log.info("Scheduling delayed disconnect cleanup for user {} from WAITING room {} ({}s grace period)",
								userId, roomCode, DISCONNECT_GRACE_PERIOD_SECONDS);

						ScheduledFuture<?> task = gameScheduler.schedule(() -> {
							pendingDisconnects.remove(userId);
							try {
								if (activeSessionsByUser.containsKey(userId)) {
									return;
								}
								log.info("Grace period expired — removing disconnected user {} from WAITING room {}", userId, roomCode);
								roomService.leaveRoom(roomCode, userId);

								RoomDto updatedRoom = roomService.getRoomDetails(roomCode);
								if ("DISBANDED".equalsIgnoreCase(updatedRoom.getStatus())) {
									eventPublisher.publishRoomState(roomCode, GameEventType.ROOM_DISBANDED, updatedRoom);
								} else {
									eventPublisher.publishRoomState(roomCode, GameEventType.PLAYER_LEFT, updatedRoom);
								}
							} catch (Exception e) {
								log.warn("Error during delayed disconnect cleanup for user {}: {}", userId, e.getMessage());
							}
						}, Instant.now().plusSeconds(DISCONNECT_GRACE_PERIOD_SECONDS));

						pendingDisconnects.put(userId, task);
					}
				}
			} catch (Exception e) {
				log.error("Error handling STOMP disconnect event: {}", e.getMessage());
			}
		}
	}
}
