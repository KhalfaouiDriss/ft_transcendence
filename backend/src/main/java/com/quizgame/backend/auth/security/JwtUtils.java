package com.quizgame.backend.auth.security;

import com.quizgame.backend.common.config.AppProperties;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtUtils {

	private static final Logger log = LoggerFactory.getLogger(JwtUtils.class);

	private final SecretKey key;
	private final long accessTokenExpirationMs;

	public JwtUtils(AppProperties appProperties) {
		this.key = Keys.hmacShaKeyFor(
				appProperties.getJwt().getSecret().getBytes(StandardCharsets.UTF_8));
		this.accessTokenExpirationMs = appProperties.getJwt().getAccessTokenExpirationMs();
	}

	public String generateAccessToken(UUID userId, String email) {
		Date now = new Date();
		Date expiry = new Date(now.getTime() + accessTokenExpirationMs);

		return Jwts.builder()
				.subject(userId.toString())
				.claim("email", email)
				.issuedAt(now)
				.expiration(expiry)
				.signWith(key)
				.compact();
	}

	public UUID getUserIdFromToken(String token) {
		Claims claims = parseToken(token);
		return UUID.fromString(claims.getSubject());
	}

	public boolean validateToken(String token) {
		try {
			parseToken(token);
			return true;
		} catch (JwtException | IllegalArgumentException e) {
			log.warn("Invalid JWT: {}", e.getMessage());
			return false;
		}
	}

	public String generate2faPreAuthToken(UUID userId, String email) {
		Date now = new Date();
		Date expiry = new Date(now.getTime() + 300_000L); // 5 minutes

		return Jwts.builder()
				.subject(userId.toString())
				.claim("email", email)
				.claim("type", "2FA_PRE_AUTH")
				.issuedAt(now)
				.expiration(expiry)
				.signWith(key)
				.compact();
	}

	public UUID validate2faPreAuthToken(String token) {
		try {
			Claims claims = parseToken(token);
			String type = claims.get("type", String.class);
			if (!"2FA_PRE_AUTH".equals(type)) {
				throw new org.springframework.security.authentication.BadCredentialsException("Invalid 2FA token type");
			}
			return UUID.fromString(claims.getSubject());
		} catch (JwtException | IllegalArgumentException e) {
			log.warn("Invalid 2FA pre-auth token: {}", e.getMessage());
			throw new org.springframework.security.authentication.BadCredentialsException("Invalid or expired 2FA session");
		}
	}

	private Claims parseToken(String token) {
		return Jwts.parser()
				.verifyWith(key)
				.build()
				.parseSignedClaims(token)
				.getPayload();
	}
}
