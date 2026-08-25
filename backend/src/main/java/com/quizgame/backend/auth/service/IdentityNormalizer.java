package com.quizgame.backend.auth.service;

import java.util.Locale;

public final class IdentityNormalizer {

	private IdentityNormalizer() {
	}

	public static String normalizeEmail(String email) {
		return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
	}

	public static String normalizeText(String value) {
		return value == null ? null : value.trim();
	}
}
