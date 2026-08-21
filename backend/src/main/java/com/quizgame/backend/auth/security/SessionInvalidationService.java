package com.quizgame.backend.auth.security;

import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class SessionInvalidationService {

	private final SessionRegistry sessionRegistry;

	public SessionInvalidationService(SessionRegistry sessionRegistry) {
		this.sessionRegistry = sessionRegistry;
	}

	public void invalidateUserSessions(UUID userId) {
		for (SessionInformation session : sessionRegistry.getAllSessions(new SessionPrincipal(userId), false))
			session.expireNow();
	}
}
