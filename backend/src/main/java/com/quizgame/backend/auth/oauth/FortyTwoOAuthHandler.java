package com.quizgame.backend.auth.oauth;

import com.quizgame.backend.auth.security.JwtUtils;
import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.auth.entity.RefreshToken;
import com.quizgame.backend.auth.repository.RefreshTokenRepository;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

import com.quizgame.backend.auth.security.CookieUtils;

@Component
public class FortyTwoOAuthHandler implements AuthenticationSuccessHandler {

	private static final Logger log = LoggerFactory.getLogger(FortyTwoOAuthHandler.class);

	private final UserRepository userRepository;
	private final RefreshTokenRepository refreshTokenRepository;
	private final JwtUtils jwtUtils;
	private final AppProperties appProperties;
	private final CookieUtils cookieUtils;

	public FortyTwoOAuthHandler(UserRepository userRepository,
			RefreshTokenRepository refreshTokenRepository,
			JwtUtils jwtUtils,
			AppProperties appProperties,
			CookieUtils cookieUtils) {
		this.userRepository = userRepository;
		this.refreshTokenRepository = refreshTokenRepository;
		this.jwtUtils = jwtUtils;
		this.appProperties = appProperties;
		this.cookieUtils = cookieUtils;
	}

	@Override
	public void onAuthenticationSuccess(HttpServletRequest request,
			HttpServletResponse response,
			Authentication authentication) throws IOException {

		OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
		OAuth2User oauthUser = oauthToken.getPrincipal();
		Map<String, Object> attributes = oauthUser.getAttributes();

		String oauthId = String.valueOf(attributes.get("id"));
		String login = (String) attributes.get("login");
		String email = (String) attributes.get("email");
		String firstName = (String) attributes.get("first_name");
		String lastName = (String) attributes.get("last_name");
		String avatarUrl = null;

		Object imageObj = attributes.get("image");
		if (imageObj instanceof Map<?, ?> imageMap) {
			Object linkObj = imageMap.get("link");
			if (linkObj != null) {
				avatarUrl = linkObj.toString();
			}
		}

		final String finalAvatarUrl = avatarUrl;

		User user = userRepository.findByOauthProviderAndOauthId("FORTY_TWO", oauthId)
				.orElseGet(() -> {
					String nickname = generateUniqueNickname(login);
					User newUser = User.builder()
							.firstName(firstName != null ? firstName : login)
							.lastName(lastName != null ? lastName : "")
							.nickname(nickname)
							.email(email)
							.oauthProvider("FORTY_TWO")
							.oauthId(oauthId)
							.avatarUrl(finalAvatarUrl)
							.emailVerified(true)
							.build();
					log.info("Created new OAuth user: {} ({})", nickname, email);
					return userRepository.save(newUser);
				});

		if (user.getAvatarUrl() == null && finalAvatarUrl != null) {
			user.setAvatarUrl(finalAvatarUrl);
			userRepository.save(user);
		}

		if (Boolean.TRUE.equals(user.getIs2faEnabled())) {
			String preAuthToken = jwtUtils.generate2faPreAuthToken(user.getId(), user.getEmail());
			String frontendUrl = appProperties.getOauth().getFrontendRedirectUrl();
			String redirectUrl;
			if (frontendUrl.contains("/home")) {
				redirectUrl = frontendUrl.replace("/home", "/login") + "?requires2fa=true&preAuthToken=" + preAuthToken;
			} else {
				redirectUrl = frontendUrl + (frontendUrl.contains("?") ? "&" : "?") + "requires2fa=true&preAuthToken=" + preAuthToken;
			}
			log.info("2FA required for OAuth login of user {}. Redirecting to {}", user.getEmail(), redirectUrl);
			response.sendRedirect(redirectUrl);
			return;
		}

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

		cookieUtils.addTokenCookies(response, accessToken, rawRefreshToken);
		response.sendRedirect(appProperties.getOauth().getFrontendRedirectUrl());
	}

	private String generateUniqueNickname(String login) {
		String base = login.length() > 25 ? login.substring(0, 25) : login;
		if (!userRepository.existsByNickname(base)) {
			return base;
		}
		for (int i = 1; i <= 999; i++) {
			String candidate = base + i;
			if (candidate.length() <= 30 && !userRepository.existsByNickname(candidate)) {
				return candidate;
			}
		}
		return base + UUID.randomUUID().toString().substring(0, 4);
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
