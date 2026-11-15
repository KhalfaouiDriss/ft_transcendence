package com.aitquiz.backend.auth.oauth;

import com.aitquiz.backend.auth.security.SessionAuthenticationService;
import com.aitquiz.backend.auth.service.IdentityNormalizer;
import com.aitquiz.backend.common.config.AppProperties;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Map;
import java.util.Optional;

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
		String email = IdentityNormalizer.normalizeEmail((String) attributes.get("email"));
		String firstName = (String) attributes.get("first_name");
		String lastName = (String) attributes.get("last_name");
		String normalizedFirstName = IdentityNormalizer.normalizeText(firstName != null ? firstName : login);
		String normalizedLastName = IdentityNormalizer.normalizeText(lastName != null ? lastName : "");
		String normalizedLogin = IdentityNormalizer.normalizeText(login);
		String avatarUrl = null;

		Object imageObj = attributes.get("image");
		if (imageObj instanceof Map<?, ?> imageMap) {
			Object linkObj = imageMap.get("link");
			if (linkObj != null)
				avatarUrl = linkObj.toString();
		}

		final String finalAvatarUrl = avatarUrl;

		User existingOAuthUser = userRepository.findByOauthProviderAndOauthId("FORTY_TWO", oauthId).orElse(null);
		if (existingOAuthUser == null && (email == null || email.isBlank())) {
			sessionAuthenticationService.clearAuthentication(request, response);
			response.sendRedirect(oauthErrorRedirect("missing_email"));
			return;
		}
		if (existingOAuthUser == null && userRepository.existsByEmail(email)) {
			sessionAuthenticationService.clearAuthentication(request, response);
			response.sendRedirect(oauthErrorRedirect("email_conflict"));
			return;
		}
		if (existingOAuthUser == null && (!isValidRequiredIdentityValue(normalizedFirstName)
				|| !isValidOptionalIdentityValue(normalizedLastName)
				|| !isValidNickname(normalizedLogin))) {
			sessionAuthenticationService.clearAuthentication(request, response);
			response.sendRedirect(oauthErrorRedirect("invalid_identity"));
			return;
		}

		User user;
		try {
			user = Optional.ofNullable(existingOAuthUser).orElseGet(() -> {
					User newUser = User.builder()
							.firstName(normalizedFirstName)
							.lastName(normalizedLastName)
							.nickname(normalizedLogin)
							.email(email)
							.oauthProvider("FORTY_TWO")
							.oauthId(oauthId)
							.avatarUrl(finalAvatarUrl)
							.emailVerified(true)
							.build();
					log.info("Created new OAuth user {}", login);
					return userRepository.save(newUser);
			});
		} catch (DataIntegrityViolationException ex) {
			sessionAuthenticationService.clearAuthentication(request, response);
			response.sendRedirect(oauthErrorRedirect("identity_conflict"));
			return;
		}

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
			log.info("2FA required for OAuth login of user {}", user.getId());
			response.sendRedirect(redirectUrl);
			return;
		}

		sessionAuthenticationService.replaceOAuthAuthentication(user.getId(), request, response);
		response.sendRedirect(appProperties.getOauth().getFrontendRedirectUrl());
	}

	private static boolean isValidRequiredIdentityValue(String value) {
		return value != null && !value.isBlank() && value.length() <= User.NAME_MAX_LENGTH;
	}

	private static boolean isValidOptionalIdentityValue(String value) {
		return value != null && value.length() <= User.NAME_MAX_LENGTH;
	}

	private static boolean isValidNickname(String value) {
		return value != null && !value.isBlank() && value.length() <= User.NICKNAME_MAX_LENGTH;
	}

	private String oauthErrorRedirect(String error) {
		String frontendUrl = appProperties.getOauth().getFrontendRedirectUrl();
		String loginUrl = frontendUrl.contains("/home") ? frontendUrl.replace("/home", "/login") : frontendUrl;
		return loginUrl + (loginUrl.contains("?") ? "&" : "?") + "oauth_error=" + error;
	}

}
