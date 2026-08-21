package com.quizgame.backend.websocket.config;

import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.websocket.security.WebSocketAuthInterceptor;
import lombok.extern.slf4j.Slf4j;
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
@Slf4j
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {


	private final AppProperties appProperties;
	private final WebSocketAuthInterceptor authInterceptor;

	public WebSocketConfig(AppProperties appProperties, WebSocketAuthInterceptor authInterceptor) {
		this.appProperties = appProperties;
		this.authInterceptor = authInterceptor;
	}

	@Override
	public void registerStompEndpoints(StompEndpointRegistry registry) {
		registry.addEndpoint("/ws-quiz")
				.setAllowedOrigins(appProperties.getSecurity().getAllowedOrigins().toArray(String[]::new))
				.withSockJS();
		registry.addEndpoint("/ws")
				.setAllowedOrigins(appProperties.getSecurity().getAllowedOrigins().toArray(String[]::new));
		log.info("Registered session-authenticated STOMP endpoints: /ws-quiz and /ws");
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
