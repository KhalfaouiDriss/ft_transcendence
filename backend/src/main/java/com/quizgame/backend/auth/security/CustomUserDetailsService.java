package com.quizgame.backend.auth.security;

import com.quizgame.backend.user.entity.User;
import com.quizgame.backend.user.repository.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

/**
 * Loads user details from the database for Spring Security authentication.
 * Used by the JWT filter to set the SecurityContext after token validation.
 */
@Service
public class CustomUserDetailsService implements UserDetailsService {

	private final UserRepository userRepository;

	public CustomUserDetailsService(UserRepository userRepository) {
		this.userRepository = userRepository;
	}

	@Override
	public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));

		return new org.springframework.security.core.userdetails.User(
				user.getId().toString(),
				user.getPasswordHash() != null ? user.getPasswordHash() : "",
				List.of(new SimpleGrantedAuthority("ROLE_USER")));
	}

	public UserDetails loadUserById(UUID userId) {
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new UsernameNotFoundException("User not found: " + userId));

		return new org.springframework.security.core.userdetails.User(
				user.getId().toString(),
				user.getPasswordHash() != null ? user.getPasswordHash() : "",
				List.of(new SimpleGrantedAuthority("ROLE_USER")));
	}
}
