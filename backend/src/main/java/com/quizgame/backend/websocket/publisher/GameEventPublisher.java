package com.quizgame.backend.websocket.publisher;

import com.quizgame.backend.websocket.dto.GameEventDto;
import com.quizgame.backend.websocket.dto.GameEventType;
import com.quizgame.backend.websocket.dto.QuestionBroadcastDto;
import com.quizgame.backend.websocket.dto.ScoreboardBroadcastDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class GameEventPublisher {

	private static final Logger log = LoggerFactory.getLogger(GameEventPublisher.class);
	private final SimpMessagingTemplate messagingTemplate;

	public GameEventPublisher(SimpMessagingTemplate messagingTemplate) {
		this.messagingTemplate = messagingTemplate;
	}

	public <T> void publishRoomState(String roomCode, GameEventType type, T payload) {
		String destination = "/topic/room/" + roomCode + "/state";
		GameEventDto<T> event = GameEventDto.<T>builder()
				.type(type)
				.roomCode(roomCode)
				.payload(payload)
				.timestamp(LocalDateTime.now())
				.build();
		log.debug("Publishing STOMP room state event to {}: {}", destination, type);
		messagingTemplate.convertAndSend(destination, event);
	}

	public void publishQuestion(String roomCode, QuestionBroadcastDto questionDto) {
		String destination = "/topic/room/" + roomCode + "/question";
		log.debug("Publishing question {} to STOMP topic {}", questionDto.getQuestionIndex(), destination);
		messagingTemplate.convertAndSend(destination, questionDto);
	}

	public void publishScores(String roomCode, ScoreboardBroadcastDto scoreDto) {
		String destination = "/topic/room/" + roomCode + "/scores";
		log.debug("Publishing score update for question {} to STOMP topic {}", scoreDto.getQuestionIndex(),
				destination);
		messagingTemplate.convertAndSend(destination, scoreDto);
	}

	public void publishPublicRoomsUpdate() {
		String destination = "/topic/public-rooms/update";
		log.debug("Publishing public rooms update trigger to {}", destination);
		messagingTemplate.convertAndSend(destination, "UPDATE");
	}

	public void sendUserError(String usernameOrUserId, String errorMessage) {
		String destination = "/queue/errors";
		log.warn("Sending direct STOMP error to user {}: {}", usernameOrUserId, errorMessage);
		messagingTemplate.convertAndSendToUser(usernameOrUserId, destination, errorMessage);
	}
}