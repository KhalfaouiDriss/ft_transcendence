package com.quizgame.backend.auth.service;

import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;

@Service
@Slf4j
public class UnverifiedUserCleanupService {

	private static final long CLEANUP_INTERVAL_MILLISECONDS = 60 * 60 * 1_000L;

	private final UserRepository userRepository;
	private final AppProperties appProperties;
	private final Clock clock;

	public UnverifiedUserCleanupService(UserRepository userRepository, AppProperties appProperties, Clock clock) {
		this.userRepository = userRepository;
		this.appProperties = appProperties;
		this.clock = clock;
	}

	@Scheduled(fixedDelay = CLEANUP_INTERVAL_MILLISECONDS)
	@Transactional
	public int cleanupStaleUnverifiedRegistrations() {
		LocalDateTime cutoff = LocalDateTime.now(clock)
				.minusDays(appProperties.getAuth().getUnverifiedUserRetentionDays());
		int deleted = userRepository.deleteStaleUnverifiedRegistrations(cutoff);
		if (deleted > 0)
			log.info("Removed {} stale unverified registration(s)", deleted);
		return deleted;
	}
}
