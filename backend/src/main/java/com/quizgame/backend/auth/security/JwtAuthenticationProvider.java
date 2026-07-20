package com.quizgame.backend.auth.security;

import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class JwtAuthenticationProvider implements AuthenticationProvider {

	private final JwtUtils jwtUtils;
	private final CustomUserDetailsService userDetailsService;

	public JwtAuthenticationProvider(JwtUtils jwtUtils, CustomUserDetailsService userDetailsService) {
		this.jwtUtils = jwtUtils;
		this.userDetailsService = userDetailsService;
	}

	@Override
	public Authentication authenticate(Authentication authentication) throws AuthenticationException {
		JwtAuthenticationToken jwtAuth = (JwtAuthenticationToken) authentication;
		String token = jwtAuth.getRawToken();
		if (token == null || !jwtUtils.validateToken(token))
			throw new BadCredentialsException("Invalid or expired JWT token");

		try {
			UUID userId = jwtUtils.getUserIdFromToken(token);
			UserDetails userDetails = userDetailsService.loadUserById(userId);

			return new JwtAuthenticationToken(userDetails, token, userDetails.getAuthorities());
		} catch (Exception e) {
			throw new BadCredentialsException("Failed to extract user from token", e);
		}
	}

	@Override
	public boolean supports(Class<?> authentication) {
		return JwtAuthenticationToken.class.isAssignableFrom(authentication);
	}
}
