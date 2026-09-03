package com.quizgame.backend.auth.security;

import com.quizgame.backend.common.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class SessionAuthenticationService {

	static final String PENDING_2FA = SessionAuthenticationService.class.getName() + ".PENDING_2FA";
	private static final long PENDING_2FA_TTL_SECONDS = 300;

	private final SecurityContextRepository securityContextRepository;
	private final SessionAuthenticationStrategy sessionAuthenticationStrategy;
	private final SessionRegistry sessionRegistry;
	private final CsrfTokenRepository csrfTokenRepository;
	private final int pendingTwoFactorMaxAttempts;
	private final SecurityContextHolderStrategy securityContextHolderStrategy =
			SecurityContextHolder.getContextHolderStrategy();

	public SessionAuthenticationService(SecurityContextRepository securityContextRepository,
			SessionAuthenticationStrategy sessionAuthenticationStrategy,
			SessionRegistry sessionRegistry,
			CsrfTokenRepository csrfTokenRepository,
			AppProperties appProperties) {
		this.securityContextRepository = securityContextRepository;
		this.sessionAuthenticationStrategy = sessionAuthenticationStrategy;
		this.sessionRegistry = sessionRegistry;
		this.csrfTokenRepository = csrfTokenRepository;
		this.pendingTwoFactorMaxAttempts = appProperties.getAuth().getPendingTwoFactorMaxAttempts();
	}

	public void authenticate(UUID userId, HttpServletRequest request, HttpServletResponse response) {
		Authentication authentication = authenticationFor(userId);
		sessionAuthenticationStrategy.onAuthentication(authentication, request, response);
		saveAuthentication(authentication, request, response);
		clearPendingTwoFactor(request);
		rotateCsrfToken(request, response);
	}

	/** Replaces the OAuth principal after Spring's OAuth filter has already established the session. */
	public void replaceOAuthAuthentication(UUID userId, HttpServletRequest request, HttpServletResponse response) {
		removeCurrentSessionRegistration(request);
		Authentication authentication = authenticationFor(userId);
		saveAuthentication(authentication, request, response);
		HttpSession session = request.getSession(false);
		if (session != null)
			sessionRegistry.registerNewSession(session.getId(), authentication.getPrincipal());
		clearPendingTwoFactor(request);
		rotateCsrfToken(request, response);
	}

	public void beginTwoFactor(UUID userId, HttpServletRequest request, HttpServletResponse response) {
		removeCurrentSessionRegistration(request);
		SecurityContext emptyContext = securityContextHolderStrategy.createEmptyContext();
		securityContextHolderStrategy.setContext(emptyContext);
		securityContextRepository.saveContext(emptyContext, request, response);

		HttpSession session = request.getSession(true);
		session.setAttribute(PENDING_2FA,
				new PendingTwoFactor(userId, Instant.now().plusSeconds(PENDING_2FA_TTL_SECONDS), 0));
		rotateCsrfToken(request, response);
	}

	public void clearAuthentication(HttpServletRequest request, HttpServletResponse response) {
		removeCurrentSessionRegistration(request);
		SecurityContext emptyContext = securityContextHolderStrategy.createEmptyContext();
		securityContextHolderStrategy.setContext(emptyContext);
		securityContextRepository.saveContext(emptyContext, request, response);
		clearPendingTwoFactor(request);
	}

	public UUID requirePendingTwoFactorUser(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		if (session == null)
			throw new org.springframework.security.authentication.BadCredentialsException(
					"Invalid or expired 2FA session");

		Object value = session.getAttribute(PENDING_2FA);
		if (!(value instanceof PendingTwoFactor pending) || !Instant.now().isBefore(pending.expiresAt())) {
			clearPendingTwoFactor(request);
			throw new org.springframework.security.authentication.BadCredentialsException(
					"Invalid or expired 2FA session");
		}
		return pending.userId();
	}

	public void recordPendingTwoFactorFailure(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		if (session == null)
			return;
		Object value = session.getAttribute(PENDING_2FA);
		if (!(value instanceof PendingTwoFactor pending))
			return;
		int attempts = pending.failedAttempts() + 1;
		if (attempts > pendingTwoFactorMaxAttempts) {
			session.removeAttribute(PENDING_2FA);
			return;
		}
		session.setAttribute(PENDING_2FA,
				new PendingTwoFactor(pending.userId(), pending.expiresAt(), attempts));
	}

	private void clearPendingTwoFactor(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		if (session != null)
			session.removeAttribute(PENDING_2FA);
	}

	private Authentication authenticationFor(UUID userId) {
		SessionPrincipal principal = new SessionPrincipal(userId);
		return UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities());
	}

	private void saveAuthentication(Authentication authentication, HttpServletRequest request,
			HttpServletResponse response) {
		SecurityContext context = securityContextHolderStrategy.createEmptyContext();
		context.setAuthentication(authentication);
		securityContextHolderStrategy.setContext(context);
		securityContextRepository.saveContext(context, request, response);
	}

	private void removeCurrentSessionRegistration(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		if (session != null && sessionRegistry.getSessionInformation(session.getId()) != null)
			sessionRegistry.removeSessionInformation(session.getId());
	}

	private void rotateCsrfToken(HttpServletRequest request, HttpServletResponse response) {
		csrfTokenRepository.saveToken(null, request, response);
		CsrfToken token = csrfTokenRepository.generateToken(request);
		csrfTokenRepository.saveToken(token, request, response);
	}

	record PendingTwoFactor(UUID userId, Instant expiresAt, int failedAttempts) implements java.io.Serializable {
		PendingTwoFactor(UUID userId, Instant expiresAt) {
			this(userId, expiresAt, 0);
		}
	}
}
