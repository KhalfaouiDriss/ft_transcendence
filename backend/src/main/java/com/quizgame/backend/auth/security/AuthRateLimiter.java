package com.quizgame.backend.auth.security;

import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.common.exception.RateLimitExceededException;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class AuthRateLimiter {

	private static final int MAX_BUCKETS = 10_000;
	private final Map<String, Window> windows = new ConcurrentHashMap<>();
	private final Clock clock;
	private final AppProperties.Auth properties;

	public AuthRateLimiter(Clock clock, AppProperties appProperties) {
		this.clock = clock;
		this.properties = appProperties.getAuth();
	}

	public void checkCodeIssue(String identity, String clientAddress) {
		consume("issue:cooldown:" + identity, 1, Duration.ofSeconds(properties.getResendCooldownSeconds()));
		consume("issue:identity:" + identity, properties.getCodeIssueLimit(),
				Duration.ofMinutes(properties.getRateWindowMinutes()));
		consume("issue:client:" + clientAddress, properties.getCodeIssueClientLimit(),
				Duration.ofMinutes(properties.getClientIssueWindowMinutes()));
	}

	public void checkRegistrationAttempt(String clientAddress) {
		consume("register:client:" + clientAddress, properties.getRegistrationAttemptLimit(),
				Duration.ofMinutes(properties.getRegistrationAttemptWindowMinutes()));
	}

	public void checkLogin(String identity, String clientAddress) {
		consume("login:identity:" + identity, properties.getLoginLimit(),
				Duration.ofMinutes(properties.getRateWindowMinutes()));
		consume("login:client:" + clientAddress, properties.getLoginClientLimit(),
				Duration.ofMinutes(properties.getRateWindowMinutes()));
	}

	public void checkCodeVerification(String identity, String clientAddress) {
		consume("verify:identity:" + identity, properties.getVerificationLimit(),
				Duration.ofMinutes(properties.getRateWindowMinutes()));
		consume("verify:client:" + clientAddress, properties.getVerificationClientLimit(),
				Duration.ofMinutes(properties.getRateWindowMinutes()));
	}

	private void consume(String key, int limit, Duration duration) {
		Instant now = clock.instant();
		if (windows.size() >= MAX_BUCKETS) {
			windows.entrySet().removeIf(entry -> !entry.getValue().expiresAt.isAfter(now));
			if (windows.size() >= MAX_BUCKETS && !windows.containsKey(key))
				throw new RateLimitExceededException(60);
		}

		Window window = windows.compute(key, (ignored, current) -> {
			if (current == null || !current.expiresAt.isAfter(now))
				return new Window(1, now.plus(duration));
			return new Window(current.count + 1, current.expiresAt);
		});

		if (window.count > limit)
			throw new RateLimitExceededException(Duration.between(now, window.expiresAt).toSeconds());
	}

	private record Window(int count, Instant expiresAt) {
	}
}
