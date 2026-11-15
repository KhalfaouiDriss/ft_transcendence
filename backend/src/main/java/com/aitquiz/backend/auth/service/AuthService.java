package com.aitquiz.backend.auth.service;

import com.aitquiz.backend.auth.dto.LoginRequest;
import com.aitquiz.backend.auth.dto.LoginVerifyRequest;
import com.aitquiz.backend.auth.dto.RegisterRequest;
import com.aitquiz.backend.auth.security.AuthRateLimiter;
import com.aitquiz.backend.common.exception.DuplicateResourceException;
import com.aitquiz.backend.common.exception.EmailNotVerifiedException;
import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Slf4j
public class AuthService {

	private final UserRepository userRepository;
	private final PasswordHashingService passwordHashingService;
	private final TwoFactorService twoFactorService;
	private final AuthRateLimiter authRateLimiter;
	private final EmailVerificationService emailVerificationService;
	private final PasswordResetService passwordResetService;

	public AuthService(UserRepository userRepository,
			PasswordHashingService passwordHashingService,
			TwoFactorService twoFactorService,
			AuthRateLimiter authRateLimiter,
			EmailVerificationService emailVerificationService,
			PasswordResetService passwordResetService) {
		this.userRepository = userRepository;
		this.passwordHashingService = passwordHashingService;
		this.twoFactorService = twoFactorService;
		this.authRateLimiter = authRateLimiter;
		this.emailVerificationService = emailVerificationService;
		this.passwordResetService = passwordResetService;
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
			emailVerificationService.issue(existingUser);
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
			emailVerificationService.issue(user);
		} catch (DataIntegrityViolationException ex) {
			throw new DuplicateResourceException("Email or nickname is already in use");
		}
	}

	public UUID verifyEmail(String rawEmail, String code) {
		return emailVerificationService.verify(rawEmail, code);
	}

	public void resendVerification(String rawEmail) {
		emailVerificationService.resend(rawEmail);
	}

	public void issueVerificationForUser(UUID userId) {
		emailVerificationService.issueForUser(userId);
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

	public void forgotPassword(String rawEmail) {
		passwordResetService.request(rawEmail);
	}

	public void resetPassword(String rawEmail, String code, String newPassword) {
		passwordResetService.reset(rawEmail, code, newPassword);
	}

	public void verifyResetCode(String rawEmail, String code) {
		passwordResetService.verifyCode(rawEmail, code);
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
