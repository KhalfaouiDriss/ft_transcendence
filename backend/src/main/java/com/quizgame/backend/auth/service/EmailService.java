package com.quizgame.backend.auth.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.quizgame.backend.common.config.AppProperties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

	private static final Logger log = LoggerFactory.getLogger(EmailService.class);

	private final JavaMailSender mailSender;
	private final String fromAddress;
	private final String mailUsername;

	public EmailService(JavaMailSender mailSender,
			AppProperties appProperties,
			@Value("${spring.mail.username:}") String mailUsername) {
		this.mailSender = mailSender;
		this.fromAddress = appProperties.getMail().getFromAddress();
		this.mailUsername = mailUsername;
	}

	@Async
	public void sendVerificationEmail(String to, String firstName, String code) {
		if (mailUsername == null || mailUsername.isBlank()) {
			log.warn("SMTP username not configured (MAIL_USERNAME is empty). Email sending skipped for {}.", to);
			return;
		}

		String subject = "Quiz Game — Verify your email";
		String body = buildVerificationHtml(firstName, code);

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
			helper.setFrom(fromAddress);
			helper.setTo(to);
			helper.setSubject(subject);
			helper.setText(body, true);
			mailSender.send(message);
			log.info("Verification email sent to {}", to);
		} catch (Exception e) {
			log.error("Failed to send verification email to {}: {}", to, e.getMessage());
		}
	}

	private String buildVerificationHtml(String firstName, String code) {
		return """
				<div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f8f9fa; border-radius: 12px;">
				    <h2 style="color: #1a1a2e; margin-bottom: 8px;">Welcome to Quiz Game! 🎮</h2>
				    <p style="color: #4a4a68; font-size: 15px;">Hi %s,</p>
				    <p style="color: #4a4a68; font-size: 15px;">Use the code below to verify your email address:</p>
				    <div style="text-align: center; margin: 24px 0;">
				        <span style="display: inline-block; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #1a1a2e; background: #ffffff; padding: 16px 32px; border-radius: 8px; border: 2px dashed #6c63ff;">
				            %s
				        </span>
				    </div>
				    <p style="color: #888; font-size: 13px; text-align: center;">This code expires in <strong>15 minutes</strong>.</p>
				    <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 24px 0;" />
				    <p style="color: #aaa; font-size: 12px; text-align: center;">If you didn't create an account, ignore this email.</p>
				</div>
				"""
				.formatted(firstName, code);
	}

	@Async
	public void sendPasswordResetEmail(String to, String firstName, String code) {
		if (mailUsername == null || mailUsername.isBlank()) {
			log.warn("SMTP username not configured (MAIL_USERNAME is empty). Email sending skipped for {}.", to);
			return;
		}

		String subject = "Quiz Game — Reset your password";
		String body = buildPasswordResetHtml(firstName, code);

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
			helper.setFrom(fromAddress);
			helper.setTo(to);
			helper.setSubject(subject);
			helper.setText(body, true);
			mailSender.send(message);
			log.info("Password reset email sent to {}", to);
		} catch (Exception e) {
			log.error("Failed to send password reset email to {}: {}", to, e.getMessage());
		}
	}

	private String buildPasswordResetHtml(String firstName, String code) {
		return """
				<div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f8f9fa; border-radius: 12px;">
				    <h2 style="color: #1a1a2e; margin-bottom: 8px;">Password Reset 🔒</h2>
				    <p style="color: #4a4a68; font-size: 15px;">Hi %s,</p>
				    <p style="color: #4a4a68; font-size: 15px;">We received a request to reset your password. Use the code below:</p>
				    <div style="text-align: center; margin: 24px 0;">
				        <span style="display: inline-block; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #1a1a2e; background: #ffffff; padding: 16px 32px; border-radius: 8px; border: 2px dashed #e74c3c;">
				            %s
				        </span>
				    </div>
				    <p style="color: #888; font-size: 13px; text-align: center;">This code expires in <strong>15 minutes</strong>.</p>
				    <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 24px 0;" />
				    <p style="color: #aaa; font-size: 12px; text-align: center;">If you didn't request a password reset, ignore this email. Your account is safe.</p>
				</div>
				"""
				.formatted(firstName, code);
	}

	@Async
	public void sendPasswordChangedAlertEmail(String to, String firstName) {
		if (mailUsername == null || mailUsername.isBlank()) {
			log.warn("SMTP username not configured (MAIL_USERNAME is empty). Email sending skipped for {}.", to);
			return;
		}

		String subject = "Quiz Game — Password Changed Alert";
		String body = buildPasswordChangedAlertHtml(firstName);

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
			helper.setFrom(fromAddress);
			helper.setTo(to);
			helper.setSubject(subject);
			helper.setText(body, true);
			mailSender.send(message);
			log.info("Password changed alert email sent to {}", to);
		} catch (Exception e) {
			log.error("Failed to send password changed alert email to {}: {}", to, e.getMessage());
		}
	}

	private String buildPasswordChangedAlertHtml(String firstName) {
		String name = (firstName != null && !firstName.isBlank()) ? firstName : "Player";
		return """
				<div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f8f9fa; border-radius: 12px;">
				    <h2 style="color: #1a1a2e; margin-bottom: 8px;">Password Changed 🔐</h2>
				    <p style="color: #4a4a68; font-size: 15px;">Hi %s,</p>
				    <p style="color: #4a4a68; font-size: 15px;">Your account password for Quiz Game was recently changed.</p>
				    <p style="color: #e74c3c; font-size: 13px;">If you did not make this change, please reset your password immediately or contact support.</p>
				    <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 24px 0;" />
				    <p style="color: #aaa; font-size: 12px; text-align: center;">Quiz Game Security Team</p>
				</div>
				"""
				.formatted(name);
	}
}
