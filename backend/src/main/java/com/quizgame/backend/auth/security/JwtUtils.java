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

	private Claims parseToken(String token) {
		return Jwts.parser()
				.verifyWith(key)
				.build()
				.parseSignedClaims(token)
				.getPayload();
	}
}
