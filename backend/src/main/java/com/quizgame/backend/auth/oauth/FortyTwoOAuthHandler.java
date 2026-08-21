package com.quizgame.backend.auth.oauth;

import com.quizgame.backend.auth.security.SessionAuthenticationService;
import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

@Component
@Slf4j
public class FortyTwoOAuthHandler implements AuthenticationSuccessHandler {


	private final UserRepository userRepository;
	private final AppProperties appProperties;
	private final SessionAuthenticationService sessionAuthenticationService;

	public FortyTwoOAuthHandler(UserRepository userRepository,
			AppProperties appProperties,
			SessionAuthenticationService sessionAuthenticationService) {
		this.userRepository = userRepository;
		this.appProperties = appProperties;
		this.sessionAuthenticationService = sessionAuthenticationService;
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
			sessionAuthenticationService.beginTwoFactor(user.getId(), request, response);
			String frontendUrl = appProperties.getOauth().getFrontendRedirectUrl();
			String redirectUrl;
			if (frontendUrl.contains("/home")) {
				redirectUrl = frontendUrl.replace("/home", "/login") + "?requires2fa=true";
			} else {
				redirectUrl = frontendUrl + (frontendUrl.contains("?") ? "&" : "?") + "requires2fa=true";
			}
			log.info("2FA required for OAuth login of user {}. Redirecting to {}", user.getEmail(), redirectUrl);
			response.sendRedirect(redirectUrl);
			return;
		}

		sessionAuthenticationService.replaceOAuthAuthentication(user.getId(), request, response);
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

}
