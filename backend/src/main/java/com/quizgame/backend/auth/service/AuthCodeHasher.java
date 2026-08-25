package com.quizgame.backend.auth.service;

import com.quizgame.backend.common.config.AppProperties;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;

@Component
public class AuthCodeHasher {

	private static final String ALGORITHM = "HmacSHA256";
	private final byte[] secret;

	public AuthCodeHasher(AppProperties appProperties) {
		String configuredSecret = appProperties.getAuth().getCodeHmacSecret();
		if (configuredSecret == null || configuredSecret.getBytes(StandardCharsets.UTF_8).length < 32)
			throw new IllegalStateException("app.auth.code-hmac-secret must contain at least 32 bytes");
		this.secret = configuredSecret.getBytes(StandardCharsets.UTF_8).clone();
	}

	public String hash(String purpose, String code) {
		try {
			Mac mac = Mac.getInstance(ALGORITHM);
			mac.init(new SecretKeySpec(secret, ALGORITHM));
			return HexFormat.of().formatHex(mac.doFinal((purpose + ':' + code).getBytes(StandardCharsets.UTF_8)));
		} catch (GeneralSecurityException ex) {
			throw new IllegalStateException("Unable to hash authentication code", ex);
		}
	}

	public boolean matches(String purpose, String code, String expectedHash) {
		if (code == null || expectedHash == null)
			return false;
		return MessageDigest.isEqual(
				hash(purpose, code).getBytes(StandardCharsets.US_ASCII),
				expectedHash.getBytes(StandardCharsets.US_ASCII));
	}
}
