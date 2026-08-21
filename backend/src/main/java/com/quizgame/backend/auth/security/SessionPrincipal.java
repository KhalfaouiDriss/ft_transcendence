package com.quizgame.backend.auth.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** Minimal, serializable identity stored in an authenticated HTTP session. */
public record SessionPrincipal(UUID userId) implements UserDetails {

	private static final List<GrantedAuthority> AUTHORITIES =
			List.of(new SimpleGrantedAuthority("ROLE_USER"));

	@Override
	public Collection<? extends GrantedAuthority> getAuthorities() {
		return AUTHORITIES;
	}

	@Override
	public String getPassword() {
		return "";
	}

	@Override
	public String getUsername() {
		return userId.toString();
	}
}
