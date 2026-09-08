package com.aitquiz.backend.common.exception;

public class InvalidOneTimeCodeException extends RuntimeException {
	public InvalidOneTimeCodeException() {
		super("The code is invalid or has expired");
	}
}
