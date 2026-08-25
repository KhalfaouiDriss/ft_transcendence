package com.quizgame.backend.auth.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Centralizes password hashing policy so every local-password flow uses the
 * same adaptive, salted password encoder.
 *
 * <p>The salt is generated and stored inside the encoded password by the
 * configured {@link PasswordEncoder}. Callers must never generate a second
 * application-level salt or compare password hashes directly.</p>
 */
@Service
public class PasswordHashingService {

	private final PasswordEncoder passwordEncoder;

	public PasswordHashingService(PasswordEncoder passwordEncoder) {
		this.passwordEncoder = passwordEncoder;
	}

	public String hash(String rawPassword) {
		return passwordEncoder.encode(rawPassword);
	}

	public boolean matches(String rawPassword, String encodedPassword) {
		return encodedPassword != null && passwordEncoder.matches(rawPassword, encodedPassword);
	}

	public boolean needsRehash(String encodedPassword) {
		return encodedPassword != null && passwordEncoder.upgradeEncoding(encodedPassword);
	}
}
