package com.aitquiz.backend.common.exception;

public class EmailNotVerifiedException extends RuntimeException {
	public EmailNotVerifiedException(String message) {
		super(message);
	}
}
