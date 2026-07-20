package com.quizgame.backend.auth.security;

import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;

public class JwtAuthenticationToken extends AbstractAuthenticationToken {

	private final String rawToken;
	private final UserDetails principal;

	public JwtAuthenticationToken(String rawToken) {
		super(null);
		this.rawToken = rawToken;
		this.principal = null;
		setAuthenticated(false);
	}

	public JwtAuthenticationToken(UserDetails principal, String rawToken,
			Collection<? extends GrantedAuthority> authorities) {
		super(authorities);
		this.rawToken = rawToken;
		this.principal = principal;
		super.setAuthenticated(true);
	}

	@Override
	public Object getCredentials() {
		return rawToken;
	}

	@Override
	public Object getPrincipal() {
		return principal != null ? principal : rawToken;
	}

	public String getRawToken() {
		return rawToken;
	}

	@Override
	public void setAuthenticated(boolean isAuthenticated) throws IllegalArgumentException {
		if (isAuthenticated)
			throw new IllegalArgumentException(
					"Cannot set this token to trusted - use constructor which takes a GrantedAuthority list instead");
		super.setAuthenticated(false);
	}
}
