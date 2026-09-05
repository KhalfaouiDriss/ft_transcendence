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
		consume("issue:identity:" + identity, properties.getCodeIssueLimit(),
				Duration.ofSeconds(properties.getRateWindowSeconds()));
		consume("issue:client:" + clientAddress, properties.getCodeIssueClientLimit(),
				Duration.ofSeconds(properties.getClientIssueWindowSeconds()));
	}

	public void checkPasswordResetIssue(String identity, String clientAddress) {
		consume("issue:password-reset:identity:" + identity, properties.getPasswordResetIssueLimit(),
				Duration.ofSeconds(properties.getRateWindowSeconds()));
		consume("issue:client:" + clientAddress, properties.getCodeIssueClientLimit(),
				Duration.ofSeconds(properties.getClientIssueWindowSeconds()));
	}

	public void checkRegistrationAttempt(String clientAddress) {
		consume("register:client:" + clientAddress, properties.getRegistrationAttemptLimit(),
				Duration.ofSeconds(properties.getRegistrationAttemptWindowSeconds()));
	}

	public void checkLogin(String identity, String clientAddress) {
		consume("login:identity:" + identity, properties.getLoginLimit(),
				Duration.ofSeconds(properties.getRateWindowSeconds()));
		consume("login:client:" + clientAddress, properties.getLoginClientLimit(),
				Duration.ofSeconds(properties.getRateWindowSeconds()));
	}

	public void checkCodeVerification(String identity, String clientAddress) {
		consume("verify:identity:" + identity, properties.getVerificationLimit(),
				Duration.ofSeconds(properties.getRateWindowSeconds()));
		consume("verify:client:" + clientAddress, properties.getVerificationClientLimit(),
				Duration.ofSeconds(properties.getRateWindowSeconds()));
	}

	private void consume(String key, int limit, Duration duration) {
		Instant now = clock.instant();
		if (windows.size() >= MAX_BUCKETS) {
			windows.entrySet().removeIf(entry -> !entry.getValue().expiresAt.isAfter(now));
			if (windows.size() >= MAX_BUCKETS && !windows.containsKey(key))
				throw new RateLimitExceededException(30);
		}

		Window window = windows.compute(key, (ignored, current) -> {
			if (current == null || !current.expiresAt.isAfter(now))
				return new Window(1, now.plus(duration));
			return new Window(current.count + 1, current.expiresAt);
		});

		if (window.count > limit) {
			long remainingMillis = Duration.between(now, window.expiresAt).toMillis();
			long retryAfterSeconds = (remainingMillis + 999) / 1000;
			throw new RateLimitExceededException(retryAfterSeconds);
		}
	}

	private record Window(int count, Instant expiresAt) {
	}
}
