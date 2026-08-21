package com.quizgame.backend.websocket.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;

/** Ensures STOMP CONNECT inherits an authenticated principal from the HTTP handshake. */
@Component
@Slf4j
public class WebSocketAuthInterceptor implements ChannelInterceptor {

	@Override
	public Message<?> preSend(Message<?> message, MessageChannel channel) {
		StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
		if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
			if (accessor.getUser() == null) {
				log.warn("Rejected unauthenticated STOMP connection");
				throw new AccessDeniedException("Authenticated HTTP session required");
			}
			log.info("WebSocket connection authenticated for user {}", accessor.getUser().getName());
		}
		return message;
	}
}
