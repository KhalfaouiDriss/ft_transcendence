package com.aitquiz.backend.auth.service;

import com.warrenstrange.googleauth.GoogleAuthenticator;
import com.warrenstrange.googleauth.GoogleAuthenticatorKey;
import com.warrenstrange.googleauth.GoogleAuthenticatorQRGenerator;
import com.aitquiz.backend.user.entity.User;
import com.aitquiz.backend.user.repository.UserRepository;
import com.aitquiz.backend.common.exception.ResourceNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Slf4j
public class TwoFactorService {

	private static final String ISSUER = "AitQuiz";

	private final UserRepository userRepository;
	private final GoogleAuthenticator googleAuthenticator;

	public TwoFactorService(UserRepository userRepository) {
		this.userRepository = userRepository;
		this.googleAuthenticator = new GoogleAuthenticator();
	}

	@Transactional
	public TwoFactorSetupResponse setup(UUID userId) {
		User user = findUser(userId);
		if (user.getIs2faEnabled())
			throw new IllegalStateException("2FA is already enabled. Disable it first to reconfigure.");

		GoogleAuthenticatorKey credentials = googleAuthenticator.createCredentials();
		String secret = credentials.getKey();

		user.setTwoFactorSecret(secret);
		userRepository.save(user);

		String qrCodeUri = GoogleAuthenticatorQRGenerator.getOtpAuthTotpURL(
				ISSUER, user.getEmail(), credentials);

		log.info("2FA setup initiated for user {}", user.getId());
		return new TwoFactorSetupResponse(secret, qrCodeUri);
	}

	@Transactional
	public void verify(UUID userId, String code) {
		User user = findUser(userId);
		if (user.getTwoFactorSecret() == null)
			throw new IllegalStateException("2FA setup has not been initiated. Call /2fa/setup first.");
		Integer numericCode = parseCode(code);
		if (numericCode == null || !googleAuthenticator.authorize(user.getTwoFactorSecret(), numericCode))
			throw new BadCredentialsException("Invalid 2FA code");
		user.setIs2faEnabled(true);
		userRepository.save(user);
		log.info("2FA enabled for user {}", user.getId());
	}

	@Transactional
	public void disable(UUID userId, String code) {
		User user = findUser(userId);
		if (!user.getIs2faEnabled())
			throw new IllegalStateException("2FA is not enabled.");
		Integer numericCode = parseCode(code);
		if (numericCode == null || !googleAuthenticator.authorize(user.getTwoFactorSecret(), numericCode))
			throw new BadCredentialsException("Invalid 2FA code. Cannot disable.");
		user.setIs2faEnabled(false);
		user.setTwoFactorSecret(null);
		userRepository.save(user);
		log.info("2FA disabled for user {}", user.getId());
	}

	public boolean validateCode(UUID userId, String code) {
		User user = findUser(userId);
		if (!user.getIs2faEnabled() || user.getTwoFactorSecret() == null)
			return true;
		Integer numericCode = parseCode(code);
		return numericCode != null && googleAuthenticator.authorize(user.getTwoFactorSecret(), numericCode);
	}

	private Integer parseCode(String code) {
		if (code == null || !code.matches("\\d{6}"))
			return null;
		return Integer.valueOf(code);
	}

	private User findUser(UUID userId) {
		return userRepository.findById(userId)
				.orElseThrow(() -> new ResourceNotFoundException("User not found"));
	}

	public record TwoFactorSetupResponse(String secret, String qrCodeUri) {
	}
}
