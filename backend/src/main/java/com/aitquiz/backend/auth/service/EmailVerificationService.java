package com.aitquiz.backend.auth.service;

import com.aitquiz.backend.auth.entity.EmailVerificationToken;
import com.aitquiz.backend.auth.repository.EmailVerificationTokenRepository;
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
import java.util.UUID;

@Service
@Slf4j
public class EmailVerificationService {

	private static final SecureRandom RANDOM = new SecureRandom();
	private static final String PURPOSE = "email-verification";

	private final UserRepository userRepository;
	private final EmailVerificationTokenRepository tokenRepository;
	private final AuthCodeHasher codeHasher;
	private final ApplicationEventPublisher eventPublisher;
	private final AppProperties appProperties;
	private final Clock clock;

	public EmailVerificationService(UserRepository userRepository,
			EmailVerificationTokenRepository tokenRepository,
			AuthCodeHasher codeHasher,
			ApplicationEventPublisher eventPublisher,
			AppProperties appProperties,
			Clock clock) {
		this.userRepository = userRepository;
		this.tokenRepository = tokenRepository;
		this.codeHasher = codeHasher;
		this.eventPublisher = eventPublisher;
		this.appProperties = appProperties;
		this.clock = clock;
	}

	@Transactional(noRollbackFor = InvalidOneTimeCodeException.class)
	public UUID verify(String rawEmail, String code) {
		String email = IdentityNormalizer.normalizeEmail(rawEmail);
		User user = userRepository.findByEmail(email).orElseThrow(InvalidOneTimeCodeException::new);
		if (Boolean.TRUE.equals(user.getEmailVerified()))
			throw new InvalidOneTimeCodeException();

		EmailVerificationToken token = tokenRepository
				.findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(user.getId())
				.orElseThrow(InvalidOneTimeCodeException::new);
		validate(token, code);
		token.setUsed(true);
		user.setEmailVerified(true);
		tokenRepository.save(token);
		userRepository.save(user);
		log.info("Email verified for user {}", user.getId());
		return user.getId();
	}

	@Transactional
	public void resend(String rawEmail) {
		String email = IdentityNormalizer.normalizeEmail(rawEmail);
		userRepository.findWithLockByEmail(email)
				.filter(user -> !Boolean.TRUE.equals(user.getEmailVerified()))
				.ifPresent(this::issue);
	}

	@Transactional
	public void issueForUser(UUID userId) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
		if (!Boolean.TRUE.equals(user.getEmailVerified()))
			issue(user);
	}

	public void issue(User user) {
		String code = generateCode();
		tokenRepository.invalidateActiveTokens(user.getId());
		tokenRepository.save(EmailVerificationToken.builder()
				.user(user)
				.codeHash(codeHasher.hash(PURPOSE, code))
				.expiresAt(now().plusMinutes(expirationMinutes()))
				.build());
		eventPublisher.publishEvent(AuthMailEvent.verification(user.getEmail(), user.getFirstName(), code));
		log.info("Verification email event published for user {}", user.getId());
	}

	private void validate(EmailVerificationToken token, String code) {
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
