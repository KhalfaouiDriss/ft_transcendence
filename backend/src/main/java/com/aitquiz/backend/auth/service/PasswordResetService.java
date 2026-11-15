package com.aitquiz.backend.auth.service;

import com.aitquiz.backend.auth.entity.PasswordResetToken;
import com.aitquiz.backend.auth.repository.PasswordResetTokenRepository;
import com.aitquiz.backend.auth.security.SessionInvalidationService;
import com.aitquiz.backend.common.config.AppProperties;
import com.aitquiz.backend.common.exception.InvalidOneTimeCodeException;
import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDateTime;

@Service
@Slf4j
public class PasswordResetService {

	private static final SecureRandom RANDOM = new SecureRandom();
	private static final String PURPOSE = "password-reset";

	private final UserRepository userRepository;
	private final PasswordResetTokenRepository tokenRepository;
	private final PasswordHashingService passwordHashingService;
	private final SessionInvalidationService sessionInvalidationService;
	private final AuthCodeHasher codeHasher;
	private final ApplicationEventPublisher eventPublisher;
	private final AppProperties appProperties;
	private final Clock clock;

	public PasswordResetService(UserRepository userRepository,
			PasswordResetTokenRepository tokenRepository,
			PasswordHashingService passwordHashingService,
			SessionInvalidationService sessionInvalidationService,
			AuthCodeHasher codeHasher,
			ApplicationEventPublisher eventPublisher,
			AppProperties appProperties,
			Clock clock) {
		this.userRepository = userRepository;
		this.tokenRepository = tokenRepository;
		this.passwordHashingService = passwordHashingService;
		this.sessionInvalidationService = sessionInvalidationService;
		this.codeHasher = codeHasher;
		this.eventPublisher = eventPublisher;
		this.appProperties = appProperties;
		this.clock = clock;
	}

	@Transactional
	public void request(String rawEmail) {
		String email = IdentityNormalizer.normalizeEmail(rawEmail);
		boolean issued = userRepository.findWithLockByEmail(email)
				.filter(user -> Boolean.TRUE.equals(user.getEmailVerified()))
				.filter(user -> user.getPasswordHash() != null)
				.filter(user -> !"FORTY_TWO".equalsIgnoreCase(user.getOauthProvider()))
				.map(user -> {
					issue(user);
					return true;
				})
				.orElse(false);
		if (!issued)
			throw new ResourceNotFoundException("No account found with this email address");
	}

	@Transactional(noRollbackFor = InvalidOneTimeCodeException.class)
	public void reset(String rawEmail, String code, String newPassword) {
		User user = findEligibleUser(rawEmail);
		PasswordResetToken token = findActiveToken(user);
		validate(token, code);
		token.setUsed(true);
		user.setPasswordHash(passwordHashingService.hash(newPassword));
		tokenRepository.save(token);
		userRepository.saveAndFlush(user);
		sessionInvalidationService.invalidateUserSessions(user.getId());
		eventPublisher.publishEvent(AuthMailEvent.passwordChanged(user.getEmail(), user.getFirstName()));
		log.info("Password reset successfully for user {}", user.getId());
	}

	@Transactional(noRollbackFor = InvalidOneTimeCodeException.class)
	public void verifyCode(String rawEmail, String code) {
		User user = findEligibleUser(rawEmail);
		validate(findActiveToken(user), code);
	}

	private User findEligibleUser(String rawEmail) {
		String email = IdentityNormalizer.normalizeEmail(rawEmail);
		User user = userRepository.findByEmail(email).orElseThrow(InvalidOneTimeCodeException::new);
		if ("FORTY_TWO".equalsIgnoreCase(user.getOauthProvider()) || user.getPasswordHash() == null)
			throw new InvalidOneTimeCodeException();
		return user;
	}

	private PasswordResetToken findActiveToken(User user) {
		return tokenRepository.findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(user.getId())
				.orElseThrow(InvalidOneTimeCodeException::new);
	}

	private void issue(User user) {
		String code = generateCode();
		tokenRepository.invalidateActiveTokens(user.getId());
		tokenRepository.save(PasswordResetToken.builder()
				.user(user)
				.codeHash(codeHasher.hash(PURPOSE, code))
				.expiresAt(now().plusMinutes(expirationMinutes()))
				.build());
		eventPublisher.publishEvent(AuthMailEvent.passwordReset(user.getEmail(), user.getFirstName(), code));
		log.info("Password reset email event published for user {}", user.getId());
	}

	private void validate(PasswordResetToken token, String code) {
		if (!token.getExpiresAt().isAfter(now())) {
			token.setUsed(true);
			tokenRepository.save(token);
			throw new InvalidOneTimeCodeException();
		}
		if (!codeHasher.matches(PURPOSE, code, token.getCodeHash())) {
			int attempts = token.getAttemptCount() + 1;
			token.setAttemptCount(attempts);
			if (attempts >= appProperties.getAuth().getMaxCodeAttempts())
				token.setUsed(true);
			tokenRepository.save(token);
			throw new InvalidOneTimeCodeException();
		}
	}

	private int expirationMinutes() {
		return appProperties.getMail().getVerificationCodeExpirationMinutes();
	}

	private LocalDateTime now() {
		return LocalDateTime.now(clock);
	}

	private String generateCode() {
		return String.valueOf(RANDOM.nextInt(900_000) + 100_000);
	}
}
