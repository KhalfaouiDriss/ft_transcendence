package com.quizgame.backend.websocket.security;

import com.quizgame.backend.auth.security.CustomUserDetailsService;
import com.quizgame.backend.auth.security.JwtUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

	private static final Logger log = LoggerFactory.getLogger(WebSocketAuthInterceptor.class);
	private final JwtUtils jwtUtils;
	private final CustomUserDetailsService userDetailsService;

	public WebSocketAuthInterceptor(JwtUtils jwtUtils, CustomUserDetailsService userDetailsService) {
		this.jwtUtils = jwtUtils;
		this.userDetailsService = userDetailsService;
	}

	@Override
	public Message<?> preSend(Message<?> message, MessageChannel channel) {
		StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

		if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
			String token = extractToken(accessor);

			if (token != null && jwtUtils.validateToken(token)) {
				try {
					UUID userId = jwtUtils.getUserIdFromToken(token);
					UserDetails userDetails = userDetailsService.loadUserById(userId);

					UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
							userDetails, null, userDetails.getAuthorities());

					accessor.setUser(authentication);
					log.info("WebSocket connection authenticated for user: {} ({})", userDetails.getUsername(), userId);
				} catch (Exception e) {
					log.error("Failed to authenticate STOMP connection: {}", e.getMessage());
				}
			} else {
				log.warn("STOMP CONNECT frame missing or invalid JWT token");
			}
		}
		return message;
	}

	private String extractToken(StompHeaderAccessor accessor) {
		List<String> authHeaders = accessor.getNativeHeader("Authorization");
		if (authHeaders != null && !authHeaders.isEmpty()) {
			String header = authHeaders.get(0);
			if (header != null && header.startsWith("Bearer "))
				return header.substring(7);
		}

		List<String> tokenHeaders = accessor.getNativeHeader("access_token");
		if (tokenHeaders != null && !tokenHeaders.isEmpty())
			return tokenHeaders.get(0);

		String passcode = accessor.getPasscode();
		if (passcode != null && !passcode.isBlank())
			return passcode.startsWith("Bearer ") ? passcode.substring(7) : passcode;

		List<String> cookieHeaders = accessor.getNativeHeader("cookie");
		if (cookieHeaders == null || cookieHeaders.isEmpty())
			cookieHeaders = accessor.getNativeHeader("Cookie");
		if (cookieHeaders != null) {
			for (String cookieHeader : cookieHeaders) {
				if (cookieHeader != null) {
					for (String cookie : cookieHeader.split(";")) {
						String[] pair = cookie.trim().split("=", 2);
						if (pair.length == 2 && ("accessToken".equalsIgnoreCase(pair[0])
								|| "access_token".equalsIgnoreCase(pair[0])))
							return pair[1].trim();
					}
				}
			}
		}

		if (accessor.getSessionAttributes() != null) {
			Object tokenAttr = accessor.getSessionAttributes().get("accessToken");
			if (tokenAttr instanceof String str && !str.isBlank())
				return str;
		}

		return null;
	}
}
