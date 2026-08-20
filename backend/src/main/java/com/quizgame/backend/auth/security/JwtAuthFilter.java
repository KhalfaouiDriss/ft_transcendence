package com.quizgame.backend.auth.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * JWT authentication filter — reads the "Authorization: Bearer ..." header,
 * validates the token, and sets the SecurityContext.
 */
@Slf4j
public class JwtAuthFilter extends OncePerRequestFilter {


	private final AuthenticationManager authenticationManager;

	public JwtAuthFilter(AuthenticationManager authenticationManager) {
		this.authenticationManager = authenticationManager;
	}

	@Override
	protected void doFilterInternal(
			@NonNull HttpServletRequest request,
			@NonNull HttpServletResponse response,
			@NonNull FilterChain filterChain) throws ServletException, IOException {

		String token = extractToken(request);
		if (token != null) {
			try {
				JwtAuthenticationToken authRequest = new JwtAuthenticationToken(token);
				authRequest.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

				Authentication authResult = authenticationManager.authenticate(authRequest);

				SecurityContextHolder.getContext().setAuthentication(authResult);
			} catch (AuthenticationException e) {
				log.warn("JWT Authentication failed: {}", e.getMessage());
				SecurityContextHolder.clearContext();
			}
		}

		filterChain.doFilter(request, response);
	}

	private String extractToken(HttpServletRequest request) {
		String header = request.getHeader("Authorization");
		if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
			return header.substring(7);
		}
		return CookieUtils.getCookieValue(request, CookieUtils.ACCESS_TOKEN_COOKIE_NAME).orElse(null);
	}
}
