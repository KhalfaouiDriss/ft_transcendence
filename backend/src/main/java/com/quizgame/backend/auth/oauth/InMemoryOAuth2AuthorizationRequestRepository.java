package com.quizgame.backend.auth.oauth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.oauth2.client.web.AuthorizationRequestRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory repository for storing OAuth2 authorization requests keyed by the
 * OAuth2 'state' parameter.
 * Eliminates cookies and HttpSession entirely during OAuth initiation.
 * Zero cookies are set when visiting the website or starting OAuth login.
 */
@Component
public class InMemoryOAuth2AuthorizationRequestRepository
		implements AuthorizationRequestRepository<OAuth2AuthorizationRequest> {

	private static final long EXPIRATION_SECONDS = 300; // 5 minutes

	private static class StateEntry {
		final OAuth2AuthorizationRequest request;
		final Instant expiresAt;

		StateEntry(OAuth2AuthorizationRequest request, Instant expiresAt) {
			this.request = request;
			this.expiresAt = expiresAt;
		}
	}

	private final Map<String, StateEntry> authorizationRequests = new ConcurrentHashMap<>();

	@Override
	public OAuth2AuthorizationRequest loadAuthorizationRequest(HttpServletRequest request) {
		String state = request.getParameter("state");
		if (state == null || state.isBlank())
			return null;
		StateEntry entry = authorizationRequests.get(state);
		if (entry == null)
			return null;
		if (Instant.now().isAfter(entry.expiresAt)) {
			authorizationRequests.remove(state);
			return null;
		}
		return entry.request;
	}

	@Override
	public void saveAuthorizationRequest(OAuth2AuthorizationRequest authorizationRequest,
			HttpServletRequest request,
			HttpServletResponse response) {

		cleanExpiredEntries();
		if (authorizationRequest == null) {
			removeAuthorizationRequest(request, response);
			return;
		}
		String state = authorizationRequest.getState();
		if (state != null && !state.isBlank())
			authorizationRequests.put(state, new StateEntry(
					authorizationRequest,
					Instant.now().plusSeconds(EXPIRATION_SECONDS)));
	}

	@Override
	public OAuth2AuthorizationRequest removeAuthorizationRequest(HttpServletRequest request,
			HttpServletResponse response) {
		OAuth2AuthorizationRequest authorizationRequest = loadAuthorizationRequest(request);
		String state = request.getParameter("state");
		if (state != null && !state.isBlank())
			authorizationRequests.remove(state);
		return authorizationRequest;
	}

	private void cleanExpiredEntries() {
		Instant now = Instant.now();
		authorizationRequests.entrySet().removeIf(entry -> now.isAfter(entry.getValue().expiresAt));
	}
}
