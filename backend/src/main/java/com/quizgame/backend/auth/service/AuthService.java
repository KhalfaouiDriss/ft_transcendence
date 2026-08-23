package com.quizgame.backend.auth.service;

import com.quizgame.backend.auth.dto.LoginRequest;
import com.quizgame.backend.auth.dto.LoginVerifyRequest;
import com.quizgame.backend.auth.dto.RegisterRequest;
import com.quizgame.backend.auth.entity.EmailVerificationToken;
import com.quizgame.backend.auth.entity.PasswordResetToken;
import com.quizgame.backend.auth.repository.EmailVerificationTokenRepository;
import com.quizgame.backend.auth.repository.PasswordResetTokenRepository;
import com.quizgame.backend.auth.security.SessionInvalidationService;
import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.common.exception.DuplicateResourceException;
import com.quizgame.backend.common.exception.EmailNotVerifiedException;
import com.quizgame.backend.common.exception.ResourceNotFoundException;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

@Service
@Slf4j
public class AuthService {

	private static final SecureRandom RANDOM = new SecureRandom();

	private final UserRepository userRepository;
	private final EmailVerificationTokenRepository verificationTokenRepository;
	private final PasswordResetTokenRepository passwordResetTokenRepository;
	private final PasswordEncoder passwordEncoder;
	private final AppProperties appProperties;
	private final EmailService emailService;
	private final TwoFactorService twoFactorService;
	private final SessionInvalidationService sessionInvalidationService;

	public AuthService(UserRepository userRepository,
			EmailVerificationTokenRepository verificationTokenRepository,
			PasswordResetTokenRepository passwordResetTokenRepository,
			PasswordEncoder passwordEncoder,
			AppProperties appProperties,
			EmailService emailService,
			TwoFactorService twoFactorService,
			SessionInvalidationService sessionInvalidationService) {
		this.userRepository = userRepository;
		this.verificationTokenRepository = verificationTokenRepository;
		this.passwordResetTokenRepository = passwordResetTokenRepository;
		this.passwordEncoder = passwordEncoder;
		this.appProperties = appProperties;
		this.emailService = emailService;
		this.twoFactorService = twoFactorService;
		this.sessionInvalidationService = sessionInvalidationService;
	}

	@Transactional
	public void register(RegisterRequest request) {
		Optional<User> existingUserOpt = userRepository.findByEmail(request.getEmail());

		if (existingUserOpt.isEmpty()) {
			if (userRepository.existsByNickname(request.getNickname()))
				throw new DuplicateResourceException("Nickname is already taken");

			User user = User.builder()
					.firstName(request.getFirstName())
					.lastName(request.getLastName())
					.nickname(request.getNickname())
					.email(request.getEmail())
					.passwordHash(passwordEncoder.encode(request.getPassword()))
					.emailVerified(false)
					.build();
			user = userRepository.save(user);
			sendVerificationCode(user);
		} else {
			User existingUser = existingUserOpt.get();
			if (Boolean.TRUE.equals(existingUser.getEmailVerified()))
				throw new DuplicateResourceException("Email is already in use");

			boolean isSameFirstName = Objects.equals(existingUser.getFirstName(), request.getFirstName());
			boolean isSameLastName = Objects.equals(existingUser.getLastName(), request.getLastName());
			boolean isSameNickname = Objects.equals(existingUser.getNickname(), request.getNickname());
			boolean isSamePassword = existingUser.getPasswordHash() != null &&
					passwordEncoder.matches(request.getPassword(), existingUser.getPasswordHash());

			boolean isSameData = isSameFirstName && isSameLastName && isSameNickname && isSamePassword;

			if (isSameData) {
				sendVerificationCode(existingUser);
			} else {
				if (!isSameNickname) {
					Optional<User> userWithNickname = userRepository.findByNickname(request.getNickname());
					if (userWithNickname.isPresent() && !userWithNickname.get().getId().equals(existingUser.getId()))
						throw new DuplicateResourceException("Nickname is already taken");
				}
				existingUser.setFirstName(request.getFirstName());
				existingUser.setLastName(request.getLastName());
				existingUser.setNickname(request.getNickname());
				existingUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));
				existingUser = userRepository.save(existingUser);
				sendVerificationCode(existingUser);
			}
		}
	}

	@Transactional
	public User verifyEmail(String email, String code) {
		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));

		if (user.getEmailVerified())
			throw new DuplicateResourceException("Email is already verified");

		EmailVerificationToken token = verificationTokenRepository
				.findByUserIdAndCodeAndUsedFalse(user.getId(), code)
				.orElseThrow(() -> new BadCredentialsException("Invalid verification code"));

		if (token.getExpiresAt().isBefore(LocalDateTime.now()))
			throw new BadCredentialsException("Verification code has expired. Request a new one.");
		token.setUsed(true);
		verificationTokenRepository.save(token);
		user.setEmailVerified(true);
		userRepository.save(user);
		log.info("Email verified for user {}", user.getEmail());

		return user;
	}

	@Transactional
	public void resendVerification(String email) {
		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
		if (user.getEmailVerified())
			throw new DuplicateResourceException("Email is already verified");
		sendVerificationCode(user);
	}

	@Transactional
	public LoginResult login(LoginRequest request) {
		User user = userRepository.findByEmail(request.getEmail())
				.orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
		if (user.getPasswordHash() == null ||
				!passwordEncoder.matches(request.getPassword(), user.getPasswordHash()))
			throw new BadCredentialsException("Invalid email or password");
		if (!user.getEmailVerified())
			throw new EmailNotVerifiedException(
					"Please verify your email before logging in. Check your inbox for a verification code.");
		if (Boolean.TRUE.equals(user.getIs2faEnabled())) {
			log.info("2FA required for user login: {}", user.getEmail());
			return LoginResult.requiresTwoFactor(user);
		}
		return LoginResult.authenticated(user);
	}

	@Transactional
	public User verify2faLogin(UUID userId, LoginVerifyRequest request) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
		if (!Boolean.TRUE.equals(user.getIs2faEnabled()))
			throw new BadCredentialsException("2FA is not enabled for this account");
		if (request.getCode() == null || !twoFactorService.validateCode(userId, request.getCode()))
			throw new BadCredentialsException("Invalid 2FA code");
		log.info("2FA login verified successfully for user {}", user.getEmail());
		return user;
	}

	@Transactional
	public void forgotPassword(String email) {
		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new ResourceNotFoundException("No account found with this email"));
		String code = generateCode();
		int expirationMinutes = appProperties.getMail().getVerificationCodeExpirationMinutes();

		PasswordResetToken token = PasswordResetToken.builder()
				.user(user)
				.code(code)
				.expiresAt(LocalDateTime.now().plusMinutes(expirationMinutes))
				.build();
		passwordResetTokenRepository.save(token);
		emailService.sendPasswordResetEmail(user.getEmail(), user.getFirstName(), code);
		log.info("Password reset code sent to {}: {}", user.getEmail(), code);
	}

	@Transactional
	public void resetPassword(String email, String code, String newPassword) {
		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new BadCredentialsException("Invalid email or reset code"));

		PasswordResetToken token = passwordResetTokenRepository
				.findByUserIdAndCodeAndUsedFalse(user.getId(), code)
				.orElseThrow(() -> new BadCredentialsException("Invalid email or reset code"));
		if (token.getExpiresAt().isBefore(LocalDateTime.now()))
			throw new BadCredentialsException("Reset code has expired. Request a new one.");
		token.setUsed(true);
		passwordResetTokenRepository.save(token);
		user.setPasswordHash(passwordEncoder.encode(newPassword));
		userRepository.save(user);
		sessionInvalidationService.invalidateUserSessions(user.getId());
		log.info("Password reset successfully for user {}", user.getEmail());
	}

	private void sendVerificationCode(User user) {
		String code = generateCode();
		int expirationMinutes = appProperties.getMail().getVerificationCodeExpirationMinutes();

		EmailVerificationToken token = EmailVerificationToken.builder()
				.user(user)
				.code(code)
				.expiresAt(LocalDateTime.now().plusMinutes(expirationMinutes))
				.build();
		verificationTokenRepository.save(token);
		emailService.sendVerificationEmail(user.getEmail(), user.getFirstName(), code);
		log.info("Verification code sent to {}: {}", user.getEmail(), code);
	}

	private String generateCode() {
		int code = RANDOM.nextInt(900_000) + 100_000;
		return String.valueOf(code);
	}

	public record LoginResult(User user, boolean requiresTwoFactor) {
		public static LoginResult authenticated(User user) {
			return new LoginResult(user, false);
		}

		public static LoginResult requiresTwoFactor(User user) {
			return new LoginResult(user, true);
		}
	}
}
