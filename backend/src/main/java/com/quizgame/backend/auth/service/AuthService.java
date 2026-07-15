package com.quizgame.backend.auth.service;

import com.quizgame.backend.auth.dto.LoginRequest;
import com.quizgame.backend.auth.dto.RegisterRequest;
import com.quizgame.backend.auth.dto.TokenResponse;
import com.quizgame.backend.auth.entity.EmailVerificationToken;
import com.quizgame.backend.auth.entity.RefreshToken;
import com.quizgame.backend.auth.repository.EmailVerificationTokenRepository;
import com.quizgame.backend.auth.repository.RefreshTokenRepository;
import com.quizgame.backend.auth.security.JwtUtils;
import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.common.exception.DuplicateResourceException;
import com.quizgame.backend.common.exception.EmailNotVerifiedException;
import com.quizgame.backend.common.exception.ResourceNotFoundException;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;

@Service
public class AuthService {

	private static final Logger log = LoggerFactory.getLogger(AuthService.class);
	private static final SecureRandom RANDOM = new SecureRandom();

	private final UserRepository userRepository;
	private final RefreshTokenRepository refreshTokenRepository;
	private final EmailVerificationTokenRepository verificationTokenRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtUtils jwtUtils;
	private final AppProperties appProperties;
	private final EmailService emailService;

	public AuthService(UserRepository userRepository,
			RefreshTokenRepository refreshTokenRepository,
			EmailVerificationTokenRepository verificationTokenRepository,
			PasswordEncoder passwordEncoder,
			JwtUtils jwtUtils,
			AppProperties appProperties,
			EmailService emailService) {
		this.userRepository = userRepository;
		this.refreshTokenRepository = refreshTokenRepository;
		this.verificationTokenRepository = verificationTokenRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtUtils = jwtUtils;
		this.appProperties = appProperties;
		this.emailService = emailService;
	}

	@Transactional
	public void register(RegisterRequest request) {
		if (userRepository.existsByEmail(request.getEmail()))
			throw new DuplicateResourceException("Email is already in use");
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
	}

	@Transactional
	public TokenResponse verifyEmail(String email, String code) {
		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));

		if (user.getEmailVerified())
			throw new DuplicateResourceException("Email is already verified");

		EmailVerificationToken token = verificationTokenRepository
				.findByUserIdAndCodeAndUsedFalse(user.getId(), code)
				.orElseThrow(() -> new BadCredentialsException("Invalid verification code"));

		if (token.getExpiresAt().isBefore(LocalDateTime.now())) {
			throw new BadCredentialsException("Verification code has expired. Request a new one.");
		}

		token.setUsed(true);
		verificationTokenRepository.save(token);
		user.setEmailVerified(true);
		userRepository.save(user);
		log.info("Email verified for user {}", user.getEmail());

		return generateTokens(user);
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
	public TokenResponse login(LoginRequest request) {
		User user = userRepository.findByEmail(request.getEmail())
				.orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

		if (user.getPasswordHash() == null ||
				!passwordEncoder.matches(request.getPassword(), user.getPasswordHash()))
			throw new BadCredentialsException("Invalid email or password");
		if (!user.getEmailVerified())
			throw new EmailNotVerifiedException(
					"Please verify your email before logging in. Check your inbox for a verification code.");

		return generateTokens(user);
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
		log.info("Verification code sent to {}", user.getEmail());
	}

	private String generateCode() {
		int code = RANDOM.nextInt(900_000) + 100_000;
		return String.valueOf(code);
	}

	private TokenResponse generateTokens(User user) {
		String accessToken = jwtUtils.generateAccessToken(user.getId(), user.getEmail());

		String rawRefreshToken = UUID.randomUUID().toString();
		String refreshTokenHash = hashToken(rawRefreshToken);

		long refreshExpirationMs = appProperties.getJwt().getRefreshTokenExpirationMs();

		RefreshToken refreshToken = RefreshToken.builder()
				.user(user)
				.tokenHash(refreshTokenHash)
				.expiresAt(LocalDateTime.now().plusSeconds(refreshExpirationMs / 1000))
				.build();

		refreshTokenRepository.save(refreshToken);

		return TokenResponse.of(
				accessToken,
				rawRefreshToken,
				appProperties.getJwt().getAccessTokenExpirationMs());
	}

	private String hashToken(String rawToken) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			byte[] hash = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
			return Base64.getEncoder().encodeToString(hash);
		} catch (NoSuchAlgorithmException e) {
			throw new RuntimeException("SHA-256 not available", e);
		}
	}
}
