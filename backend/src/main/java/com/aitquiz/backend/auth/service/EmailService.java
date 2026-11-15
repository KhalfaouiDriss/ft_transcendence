package com.aitquiz.backend.auth.service;

import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import com.aitquiz.backend.common.config.AppProperties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Service
@Slf4j
public class EmailService {

	private final JavaMailSender mailSender;
	private final String fromAddress;
	private final String mailUsername;
	private final int codeExpirationMinutes;

	public EmailService(JavaMailSender mailSender,
			AppProperties appProperties,
			@Value("${spring.mail.username:}") String mailUsername) {
		this.mailSender = mailSender;
		this.fromAddress = appProperties.getMail().getFromAddress();
		this.mailUsername = mailUsername;
		this.codeExpirationMinutes = appProperties.getMail().getVerificationCodeExpirationMinutes();
	}

	@Async
	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	public void handle(AuthMailEvent event) {
		switch (event.type()) {
			case VERIFICATION -> sendVerificationEmail(event.email(), event.firstName(), event.code());
			case PASSWORD_RESET -> sendPasswordResetEmail(event.email(), event.firstName(), event.code());
			case PASSWORD_CHANGED -> sendPasswordChangedAlertEmail(event.email(), event.firstName());
		}
	}

	public void sendVerificationEmail(String to, String firstName, String code) {
		if (mailUsername == null || mailUsername.isBlank()) {
			log.warn("SMTP username not configured; verification email was not sent");
			return;
		}

		String subject = "AitQuiz — Verify your email";
		String body = buildVerificationText(firstName, code);

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
			helper.setFrom(fromAddress);
			helper.setTo(to);
			helper.setSubject(subject);
			helper.setText(body, false);
			mailSender.send(message);
			log.info("Verification email sent {}", code);
		} catch (Exception e) {
			log.error("Failed to send verification email: {}", e.getMessage());
		}
	}

	private String buildVerificationText(String firstName, String code) {
		String name = firstName == null || firstName.isBlank() ? "Player" : firstName;
		return """
				Welcome to AitQuiz! 🎮

				Hi %s,

				Use the code below to verify your email address:

				%s

				This code expires in %d minutes.

				If you didn't create an account, ignore this email.
				"""
				.formatted(name, code, codeExpirationMinutes);
	}

	public void sendPasswordResetEmail(String to, String firstName, String code) {
		if (mailUsername == null || mailUsername.isBlank()) {
			log.warn("SMTP username not configured; password reset email was not sent");
			return;
		}

		String subject = "AitQuiz — Reset your password";
		String body = buildPasswordResetText(firstName, code);

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
			helper.setFrom(fromAddress);
			helper.setTo(to);
			helper.setSubject(subject);
			helper.setText(body, false);
			mailSender.send(message);
			log.info("Password reset email sent");
		} catch (Exception e) {
			log.error("Failed to send password reset email: {}", e.getMessage());
		}
	}

	private String buildPasswordResetText(String firstName, String code) {
		String name = firstName == null || firstName.isBlank() ? "Player" : firstName;
		return """
				Password Reset 🔒

				Hi %s,

				We received a request to reset your password. Use the code below:

				%s

				This code expires in %d minutes.

				If you didn't request a password reset, ignore this email. Your account is safe.
				"""
				.formatted(name, code, codeExpirationMinutes);
	}

	public void sendPasswordChangedAlertEmail(String to, String firstName) {
		if (mailUsername == null || mailUsername.isBlank()) {
			log.warn("SMTP username not configured; password change alert was not sent");
			return;
		}

		String subject = "AitQuiz — Password Changed Alert";
		String body = buildPasswordChangedAlertText(firstName);

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
			helper.setFrom(fromAddress);
			helper.setTo(to);
			helper.setSubject(subject);
			helper.setText(body, false);
			mailSender.send(message);
			log.info("Password changed alert email sent");
		} catch (Exception e) {
			log.error("Failed to send password changed alert email: {}", e.getMessage());
		}
	}

	private String buildPasswordChangedAlertText(String firstName) {
		String name = (firstName != null && !firstName.isBlank()) ? firstName : "Player";
		return """
				Password Changed 🔐

				Hi %s,

				Your account password for AitQuiz was recently changed.

				If you did not make this change, please reset your password immediately or contact support.

				AitQuiz Security Team
				"""
				.formatted(name);
	}
}
