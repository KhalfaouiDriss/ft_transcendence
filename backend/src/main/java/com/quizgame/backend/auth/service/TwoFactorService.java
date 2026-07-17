package com.quizgame.backend.auth.service;

import com.warrenstrange.googleauth.GoogleAuthenticator;
import com.warrenstrange.googleauth.GoogleAuthenticatorKey;
import com.warrenstrange.googleauth.GoogleAuthenticatorQRGenerator;
import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import com.quizgame.backend.common.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class TwoFactorService {

	private static final Logger log = LoggerFactory.getLogger(TwoFactorService.class);
	private static final String ISSUER = "QuizGame";

	private final UserRepository userRepository;
	private final GoogleAuthenticator googleAuthenticator;

	public TwoFactorService(UserRepository userRepository) {
		this.userRepository = userRepository;
		this.googleAuthenticator = new GoogleAuthenticator();
	}

	@Transactional
	public TwoFactorSetupResponse setup(UUID userId) {
		User user = findUser(userId);

		if (user.getIs2faEnabled()) {
			throw new IllegalStateException("2FA is already enabled. Disable it first to reconfigure.");
		}

		GoogleAuthenticatorKey credentials = googleAuthenticator.createCredentials();
		String secret = credentials.getKey();

		user.setTwoFactorSecret(secret);
		userRepository.save(user);

		String qrCodeUri = GoogleAuthenticatorQRGenerator.getOtpAuthTotpURL(
				ISSUER, user.getEmail(), credentials);

		log.info("2FA setup initiated for user {}", user.getEmail());
		return new TwoFactorSetupResponse(secret, qrCodeUri);
	}

	@Transactional
	public void verify(UUID userId, int code) {
		User user = findUser(userId);

		if (user.getTwoFactorSecret() == null) {
			throw new IllegalStateException("2FA setup has not been initiated. Call /2fa/setup first.");
		}

		if (!googleAuthenticator.authorize(user.getTwoFactorSecret(), code)) {
			throw new BadCredentialsException("Invalid 2FA code");
		}

		user.setIs2faEnabled(true);
		userRepository.save(user);
		log.info("2FA enabled for user {}", user.getEmail());
	}

	@Transactional
	public void disable(UUID userId, int code) {
		User user = findUser(userId);

		if (!user.getIs2faEnabled()) {
			throw new IllegalStateException("2FA is not enabled.");
		}

		if (!googleAuthenticator.authorize(user.getTwoFactorSecret(), code)) {
			throw new BadCredentialsException("Invalid 2FA code. Cannot disable.");
		}

		user.setIs2faEnabled(false);
		user.setTwoFactorSecret(null);
		userRepository.save(user);
		log.info("2FA disabled for user {}", user.getEmail());
	}

	public boolean validateCode(UUID userId, int code) {
		User user = findUser(userId);
		if (!user.getIs2faEnabled() || user.getTwoFactorSecret() == null) {
			return true;
		}
		return googleAuthenticator.authorize(user.getTwoFactorSecret(), code);
	}

	private User findUser(UUID userId) {
		return userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
	}

	public record TwoFactorSetupResponse(String secret, String qrCodeUri) {
	}
}
