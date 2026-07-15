package com.quizgame.backend.auth.service;

import com.quizgame.backend.auth.dto.LoginRequest;
import com.quizgame.backend.auth.dto.RegisterRequest;
import com.quizgame.backend.auth.dto.TokenResponse;
import com.quizgame.backend.auth.entity.RefreshToken;
import com.quizgame.backend.auth.repository.RefreshTokenRepository;
import com.quizgame.backend.auth.security.JwtUtils;
import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.common.exception.DuplicateResourceException;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;

@Service
public class AuthService {

	private final UserRepository userRepository;
	private final RefreshTokenRepository refreshTokenRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtUtils jwtUtils;
	private final AppProperties appProperties;

	public AuthService(UserRepository userRepository,
			RefreshTokenRepository refreshTokenRepository,
			PasswordEncoder passwordEncoder,
			JwtUtils jwtUtils,
			AppProperties appProperties) {
		this.userRepository = userRepository;
		this.refreshTokenRepository = refreshTokenRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtUtils = jwtUtils;
		this.appProperties = appProperties;
	}

	@Transactional
	public TokenResponse register(RegisterRequest request) {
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
				.build();

		user = userRepository.save(user);
		return generateTokens(user);
	}

	@Transactional
	public TokenResponse login(LoginRequest request) {
		User user = userRepository.findByEmail(request.getEmail())
				.orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

		if (user.getPasswordHash() == null ||
				!passwordEncoder.matches(request.getPassword(), user.getPasswordHash()))
			throw new BadCredentialsException("Invalid email or password");

		return generateTokens(user);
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
