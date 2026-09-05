package com.quizgame.backend.auth.service;

import com.quizgame.backend.auth.dto.LoginRequest;
import com.quizgame.backend.auth.dto.LoginVerifyRequest;
import com.quizgame.backend.auth.dto.RegisterRequest;
import com.quizgame.backend.auth.entity.EmailVerificationToken;
import com.quizgame.backend.auth.entity.PasswordResetToken;
import com.quizgame.backend.auth.security.AuthRateLimiter;
import com.quizgame.backend.auth.repository.EmailVerificationTokenRepository;
import com.quizgame.backend.auth.repository.PasswordResetTokenRepository;
import com.quizgame.backend.auth.security.SessionInvalidationService;
import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.common.exception.DuplicateResourceException;
import com.quizgame.backend.common.exception.EmailNotVerifiedException;
import com.quizgame.backend.common.exception.InvalidOneTimeCodeException;
import com.quizgame.backend.common.exception.ResourceNotFoundException;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@Slf4j
public class AuthService {

	private static final SecureRandom RANDOM = new SecureRandom();
	private static final String VERIFICATION_PURPOSE = "email-verification";
	private static final String RESET_PURPOSE = "password-reset";

	private final UserRepository userRepository;
	private final EmailVerificationTokenRepository verificationTokenRepository;
	private final PasswordResetTokenRepository passwordResetTokenRepository;
	private final PasswordHashingService passwordHashingService;
	private final AppProperties appProperties;
	private final TwoFactorService twoFactorService;
	private final SessionInvalidationService sessionInvalidationService;
	private final AuthCodeHasher codeHasher;
	private final ApplicationEventPublisher eventPublisher;
	private final Clock clock;
	private final AuthRateLimiter authRateLimiter;

	public AuthService(UserRepository userRepository,
					   EmailVerificationTokenRepository verificationTokenRepository,
					   PasswordResetTokenRepository passwordResetTokenRepository,
					   PasswordHashingService passwordHashingService,
					   AppProperties appProperties,
					   TwoFactorService twoFactorService,
					   SessionInvalidationService sessionInvalidationService,
					   AuthCodeHasher codeHasher,
					   ApplicationEventPublisher eventPublisher,
					   Clock clock,
					   AuthRateLimiter authRateLimiter) {
		this.userRepository = userRepository;
		this.verificationTokenRepository = verificationTokenRepository;
		this.passwordResetTokenRepository = passwordResetTokenRepository;
		this.passwordHashingService = passwordHashingService;
		this.appProperties = appProperties;
		this.twoFactorService = twoFactorService;
		this.sessionInvalidationService = sessionInvalidationService;
		this.codeHasher = codeHasher;
		this.eventPublisher = eventPublisher;
		this.clock = clock;
		this.authRateLimiter = authRateLimiter;
	}

	@Transactional
	public void register(RegisterRequest request, String clientAddress) {
		String email = IdentityNormalizer.normalizeEmail(request.getEmail());
		String nickname = IdentityNormalizer.normalizeText(request.getNickname());
		User existingUser = userRepository.findWithLockByEmail(email).orElse(null);
		if (existingUser != null) {
			if (Boolean.TRUE.equals(existingUser.getEmailVerified()))
				throw new DuplicateResourceException("Email is already in use");
			authRateLimiter.checkCodeIssue(email, clientAddress);
			sendVerificationCode(existingUser);
			return;
		}

		if (userRepository.existsByNicknameIgnoreCase(nickname))
			throw new DuplicateResourceException("Nickname is already taken");

		authRateLimiter.checkCodeIssue(email, clientAddress);
		try {
			User user = User.builder()
					.firstName(IdentityNormalizer.normalizeText(request.getFirstName()))
					.lastName(IdentityNormalizer.normalizeText(request.getLastName()))
					.nickname(nickname)
					.email(email)
					.passwordHash(passwordHashingService.hash(request.getPassword()))
					.emailVerified(false)
					.build();
			user = userRepository.saveAndFlush(user);
			sendVerificationCode(user);
		} catch (DataIntegrityViolationException ex) {
			throw new DuplicateResourceException("Email or nickname is already in use");
		}
	}

	@Transactional(noRollbackFor = InvalidOneTimeCodeException.class)
	public UUID verifyEmail(String rawEmail, String code) {
		String email = IdentityNormalizer.normalizeEmail(rawEmail);
		User user = userRepository.findByEmail(email).orElseThrow(InvalidOneTimeCodeException::new);
		if (Boolean.TRUE.equals(user.getEmailVerified()))
			throw new InvalidOneTimeCodeException();

		EmailVerificationToken token = verificationTokenRepository
				.findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(user.getId())
				.orElseThrow(InvalidOneTimeCodeException::new);
		validateVerificationToken(token, code);
		token.setUsed(true);
		user.setEmailVerified(true);
		verificationTokenRepository.save(token);
		userRepository.save(user);
		log.info("Email verified for user {}", user.getId());
		return user.getId();
	}

	@Transactional
	public void resendVerification(String rawEmail) {
		String email = IdentityNormalizer.normalizeEmail(rawEmail);
		boolean issued = userRepository.findWithLockByEmail(email)
				.filter(user -> !Boolean.TRUE.equals(user.getEmailVerified()))
				.map(user -> {
					sendVerificationCode(user);
					return true;
				})
				.orElse(false);
		if (!issued)
			performDummyCodeWork(VERIFICATION_PURPOSE);
	}

	@Transactional
	public void issueVerificationForUser(UUID userId) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
		if (!Boolean.TRUE.equals(user.getEmailVerified()))
			sendVerificationCode(user);
	}

	@Transactional
	public LoginResult login(LoginRequest request) {
		String email = IdentityNormalizer.normalizeEmail(request.getEmail());
		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
		if (user.getPasswordHash() == null ||
				!passwordHashingService.matches(request.getPassword(), user.getPasswordHash()))
			throw new BadCredentialsException("Invalid email or password");
		if (!Boolean.TRUE.equals(user.getEmailVerified()))
			throw new EmailNotVerifiedException(
					"Please verify your email before logging in. Check your inbox for a verification code.");

		if (passwordHashingService.needsRehash(user.getPasswordHash())) {
			user.setPasswordHash(passwordHashingService.hash(request.getPassword()));
			userRepository.save(user);
		}
		return Boolean.TRUE.equals(user.getIs2faEnabled())
				? LoginResult.requiresTwoFactor(user.getId())
				: LoginResult.authenticated(user.getId());
	}

	@Transactional(readOnly = true)
	public UUID verify2faLogin(UUID userId, LoginVerifyRequest request) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
		if (!Boolean.TRUE.equals(user.getIs2faEnabled()))
			throw new BadCredentialsException("2FA is not enabled for this account");
		if (request.getCode() == null || !twoFactorService.validateCode(userId, request.getCode()))
			throw new BadCredentialsException("Invalid 2FA code");
		log.info("2FA login verified for user {}", user.getId());
		return user.getId();
	}

	@Transactional
	public void forgotPassword(String rawEmail) {
		String email = IdentityNormalizer.normalizeEmail(rawEmail);
		boolean issued = userRepository.findWithLockByEmail(email)
				.filter(user -> Boolean.TRUE.equals(user.getEmailVerified()))
				.filter(user -> user.getPasswordHash() != null)
				.filter(user -> !"FORTY_TWO".equalsIgnoreCase(user.getOauthProvider()))
				.map(user -> {
					sendPasswordResetCode(user);
					return true;
				})
				.orElse(false);
		if (!issued)
			throw new ResourceNotFoundException("No account found with this email address");
	}

	@Transactional(noRollbackFor = InvalidOneTimeCodeException.class)
	public void resetPassword(String rawEmail, String code, String newPassword) {
		String email = IdentityNormalizer.normalizeEmail(rawEmail);
		User user = userRepository.findByEmail(email).orElseThrow(InvalidOneTimeCodeException::new);
		if ("FORTY_TWO".equalsIgnoreCase(user.getOauthProvider()) || user.getPasswordHash() == null)
			throw new InvalidOneTimeCodeException();
		PasswordResetToken token = passwordResetTokenRepository
				.findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(user.getId())
				.orElseThrow(InvalidOneTimeCodeException::new);
		validateResetToken(token, code);
		token.setUsed(true);
		user.setPasswordHash(passwordHashingService.hash(newPassword));
		passwordResetTokenRepository.save(token);
		userRepository.saveAndFlush(user);
		sessionInvalidationService.invalidateUserSessions(user.getId());
		eventPublisher.publishEvent(AuthMailEvent.passwordChanged(user.getEmail(), user.getFirstName()));
		log.info("Password reset successfully for user {}", user.getId());
	}

	@Transactional(noRollbackFor = InvalidOneTimeCodeException.class)
	public void verifyResetCode(String rawEmail, String code) {
		String email = IdentityNormalizer.normalizeEmail(rawEmail);
		User user = userRepository.findByEmail(email).orElseThrow(InvalidOneTimeCodeException::new);
		if ("FORTY_TWO".equalsIgnoreCase(user.getOauthProvider()) || user.getPasswordHash() == null)
			throw new InvalidOneTimeCodeException();
		PasswordResetToken token = passwordResetTokenRepository
				.findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(user.getId())
				.orElseThrow(InvalidOneTimeCodeException::new);
		validateResetToken(token, code);
	}

	private void sendVerificationCode(User user) {
		String code = generateCode();
		verificationTokenRepository.invalidateActiveTokens(user.getId());
		verificationTokenRepository.save(EmailVerificationToken.builder()
				.user(user)
				.codeHash(codeHasher.hash(VERIFICATION_PURPOSE, code))
				.expiresAt(now().plusMinutes(expirationMinutes()))
				.build());
		eventPublisher.publishEvent(AuthMailEvent.verification(user.getEmail(), user.getFirstName(), code));
		log.info("Verification code issued for user {}: {}", user.getId(), code);
	}

	private void sendPasswordResetCode(User user) {
		String code = generateCode();
		passwordResetTokenRepository.invalidateActiveTokens(user.getId());
		passwordResetTokenRepository.save(PasswordResetToken.builder()
				.user(user)
				.codeHash(codeHasher.hash(RESET_PURPOSE, code))
				.expiresAt(now().plusMinutes(expirationMinutes()))
				.build());
		eventPublisher.publishEvent(AuthMailEvent.passwordReset(user.getEmail(), user.getFirstName(), code));
		log.info("Password reset code issued for user {}: {}", user.getId(), code);
	}

	private void validateVerificationToken(EmailVerificationToken token, String code) {
		if (!token.getExpiresAt().isAfter(now())) {
			token.setUsed(true);
			verificationTokenRepository.save(token);
			throw new InvalidOneTimeCodeException();
		}
		if (!codeHasher.matches(VERIFICATION_PURPOSE, code, token.getCodeHash())) {
			recordFailedAttempt(token);
			throw new InvalidOneTimeCodeException();
		}
	}

	private void validateResetToken(PasswordResetToken token, String code) {
		if (!token.getExpiresAt().isAfter(now())) {
			token.setUsed(true);
			passwordResetTokenRepository.save(token);
			throw new InvalidOneTimeCodeException();
		}
		if (!codeHasher.matches(RESET_PURPOSE, code, token.getCodeHash())) {
			recordFailedAttempt(token);
			throw new InvalidOneTimeCodeException();
		}
	}

	private void recordFailedAttempt(EmailVerificationToken token) {
		int attempts = token.getAttemptCount() + 1;
		token.setAttemptCount(attempts);
		if (attempts >= appProperties.getAuth().getMaxCodeAttempts())
			token.setUsed(true);
		verificationTokenRepository.save(token);
	}

	private void recordFailedAttempt(PasswordResetToken token) {
		int attempts = token.getAttemptCount() + 1;
		token.setAttemptCount(attempts);
		if (attempts >= appProperties.getAuth().getMaxCodeAttempts())
			token.setUsed(true);
		passwordResetTokenRepository.save(token);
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

	private void performDummyCodeWork(String purpose) {
		codeHasher.hash(purpose, generateCode());
	}

	public record LoginResult(UUID userId, boolean requiresTwoFactor) {
		public static LoginResult authenticated(UUID userId) {
			return new LoginResult(userId, false);
		}

		public static LoginResult requiresTwoFactor(UUID userId) {
			return new LoginResult(userId, true);
		}
	}
}