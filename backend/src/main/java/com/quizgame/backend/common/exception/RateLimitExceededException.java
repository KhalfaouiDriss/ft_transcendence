package com.quizgame.backend.common.exception;

public class RateLimitExceededException extends RuntimeException {
	private final long retryAfterSeconds;

	public RateLimitExceededException(long retryAfterSeconds) {
		super("Too many requests. Please try again in " + Math.max(1, retryAfterSeconds) + " seconds.");
		this.retryAfterSeconds = Math.max(1, retryAfterSeconds);
	}

	public long getRetryAfterSeconds() {
		return retryAfterSeconds;
	}
}
