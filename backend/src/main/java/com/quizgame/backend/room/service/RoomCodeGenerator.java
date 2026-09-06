package com.quizgame.backend.room.service;

import com.quizgame.backend.room.repository.RoomRepository;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
public class RoomCodeGenerator {

	private static final String CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
	private static final int CODE_LENGTH = 6;
	private final SecureRandom random = new SecureRandom();

	public String generateCode() {
		StringBuilder sb = new StringBuilder(CODE_LENGTH);
		for (int i = 0; i < CODE_LENGTH; i++)
			sb.append(CHARACTERS.charAt(random.nextInt(CHARACTERS.length())));
		return sb.toString();
	}

	public String generateUniqueCode(RoomRepository roomRepository) {
		String code;
		do {
			code = generateCode();
		} while (roomRepository.findByCodeIgnoreCase(code).isPresent());
		return code;
	}
}
