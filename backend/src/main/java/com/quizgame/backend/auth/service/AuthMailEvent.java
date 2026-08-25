package com.quizgame.backend.auth.service;

public record AuthMailEvent(Type type, String email, String firstName, String code) {
	public static AuthMailEvent verification(String email, String firstName, String code) {
		return new AuthMailEvent(Type.VERIFICATION, email, firstName, code);
	}

	public static AuthMailEvent passwordReset(String email, String firstName, String code) {
		return new AuthMailEvent(Type.PASSWORD_RESET, email, firstName, code);
	}

	public static AuthMailEvent passwordChanged(String email, String firstName) {
		return new AuthMailEvent(Type.PASSWORD_CHANGED, email, firstName, null);
	}

	public enum Type { VERIFICATION, PASSWORD_RESET, PASSWORD_CHANGED }
}
