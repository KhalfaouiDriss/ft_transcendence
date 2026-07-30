package com.quizgame.backend.websocket.config;

import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.websocket.security.WebSocketAuthInterceptor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

	private static final Logger log = LoggerFactory.getLogger(WebSocketConfig.class);

	private final AppProperties appProperties;
	private final WebSocketAuthInterceptor authInterceptor;

	public WebSocketConfig(AppProperties appProperties, WebSocketAuthInterceptor authInterceptor) {
		this.appProperties = appProperties;
		this.authInterceptor = authInterceptor;
	}

	@Override
	public void registerStompEndpoints(StompEndpointRegistry registry) {
		org.springframework.web.socket.server.HandshakeInterceptor cookieHandshakeInterceptor = new org.springframework.web.socket.server.HandshakeInterceptor() {
			@Override
			public boolean beforeHandshake(org.springframework.http.server.ServerHttpRequest request,
					org.springframework.http.server.ServerHttpResponse response,
					org.springframework.web.socket.WebSocketHandler wsHandler,
					java.util.Map<String, Object> attributes) {
				if (request instanceof org.springframework.http.server.ServletServerHttpRequest servletRequest) {
					jakarta.servlet.http.HttpServletRequest req = servletRequest.getServletRequest();
					if (req.getCookies() != null) {
						for (jakarta.servlet.http.Cookie cookie : req.getCookies()) {
							if ("accessToken".equalsIgnoreCase(cookie.getName())
									|| "access_token".equalsIgnoreCase(cookie.getName()))
								attributes.put("accessToken", cookie.getValue());
						}
					}
				}
				return true;
			}

			@Override
			public void afterHandshake(org.springframework.http.server.ServerHttpRequest request,
					org.springframework.http.server.ServerHttpResponse response,
					org.springframework.web.socket.WebSocketHandler wsHandler,
					Exception exception) {
			}
		};

		// SockJS fallback endpoint
		registry.addEndpoint("/ws-quiz")
				.setAllowedOriginPatterns("*")
				.addInterceptors(cookieHandshakeInterceptor)
				.withSockJS();
		registry.addEndpoint("/ws")
				.setAllowedOriginPatterns("*")
				.addInterceptors(cookieHandshakeInterceptor);
		log.info("Registered STOMP endpoints with Cookie Handshake Interceptor: /ws-quiz and /ws");
	}

	@Override
	public void configureMessageBroker(MessageBrokerRegistry registry) {
		registry.setApplicationDestinationPrefixes("/app");
		registry.setUserDestinationPrefix("/user");

		AppProperties.WebSocket wsProps = appProperties.getWebsocket();

		if (wsProps.isUseExternalBroker()) {
			log.info("Configuring STOMP Broker Relay to RabbitMQ at {}:{}", wsProps.getRelayHost(),
					wsProps.getRelayPort());
			registry.enableStompBrokerRelay("/topic", "/queue")
					.setRelayHost(wsProps.getRelayHost())
					.setRelayPort(wsProps.getRelayPort())
					.setClientLogin(wsProps.getClientLogin())
					.setClientPasscode(wsProps.getClientPasscode())
					.setSystemLogin(wsProps.getSystemLogin())
					.setSystemPasscode(wsProps.getSystemPasscode());
		} else {
			log.info("Configuring Simple In-Memory STOMP Broker");
			registry.enableSimpleBroker("/topic", "/queue");
		}
	}

	@Override
	public void configureClientInboundChannel(ChannelRegistration registration) {
		registration.interceptors(authInterceptor);
	}

	@Bean
	public ThreadPoolTaskScheduler gameScheduler() {
		ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
		scheduler.setPoolSize(10);
		scheduler.setThreadNamePrefix("game-timer-");
		scheduler.initialize();
		return scheduler;
	}
}
