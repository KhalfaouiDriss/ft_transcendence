package com.quizgame.backend.auth.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.quizgame.backend.auth.oauth.FortyTwoOAuthHandler;
import com.quizgame.backend.auth.oauth.InMemoryOAuth2AuthorizationRequestRepository;
import com.quizgame.backend.common.dto.ApiResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * Core security configuration for the application.
 *
 * Configures a stateless security context using JWT authentication in HttpOnly cookies,
 * custom OAuth2 authorization state in memory (zero session cookies), and CORS policy.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

	private final FortyTwoOAuthHandler fortyTwoOAuthHandler;
	private final JwtAuthenticationProvider jwtAuthenticationProvider;
	private final InMemoryOAuth2AuthorizationRequestRepository authorizationRequestRepository;

	public SecurityConfig(FortyTwoOAuthHandler fortyTwoOAuthHandler,
						  JwtAuthenticationProvider jwtAuthenticationProvider,
						  InMemoryOAuth2AuthorizationRequestRepository authorizationRequestRepository) {
		this.fortyTwoOAuthHandler = fortyTwoOAuthHandler;
		this.jwtAuthenticationProvider = jwtAuthenticationProvider;
		this.authorizationRequestRepository = authorizationRequestRepository;
	}

	@Bean
	public AuthenticationManager authenticationManager() {
		return new ProviderManager(jwtAuthenticationProvider);
	}

	@Bean
	public SecurityFilterChain securityFilterChain(HttpSecurity http, ObjectMapper objectMapper) throws Exception {
		http
				.cors(cors -> cors.configurationSource(corsConfigurationSource()))
				.csrf(csrf -> csrf.disable())
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.exceptionHandling(exceptions -> exceptions
						.defaultAuthenticationEntryPointFor((request, response, authException) -> {
							response.setStatus(HttpStatus.UNAUTHORIZED.value());
							response.setContentType(MediaType.APPLICATION_JSON_VALUE);
							objectMapper.writeValue(response.getWriter(),
									ApiResponse.error("UNAUTHORIZED", "Authentication required"));
						}, request -> request.getRequestURI().startsWith("/api/v1/")
								&& !request.getRequestURI().startsWith("/api/v1/auth/oauth/")))
				.authorizeHttpRequests(auth -> auth
						.requestMatchers(
								"/api/v1/auth/register",
								"/api/v1/auth/login",
								"/api/v1/auth/login/verify",
								"/api/v1/auth/verify-email",
								"/api/v1/auth/resend-verification",
								"/api/v1/auth/forgot-password",
								"/api/v1/auth/reset-password",
								"/api/v1/auth/session",
								"/api/v1/auth/refresh",
								"/api/v1/auth/logout",
								"/api/v1/auth/oauth/**",
								"/ws-quiz/**",
								"/ws/**",
								"/actuator/**",
								"/swagger-ui/**",
								"/swagger-ui.html",
								"/v3/api-docs/**")
						.permitAll().anyRequest().authenticated())
				.oauth2Login(oauth2 -> oauth2
						.authorizationEndpoint(auth -> auth
								.baseUri("/api/v1/auth/oauth")
								.authorizationRequestRepository(authorizationRequestRepository))
						.redirectionEndpoint(redirect -> redirect
								.baseUri("/api/v1/auth/oauth/*/callback"))
						.successHandler(fortyTwoOAuthHandler))
				.formLogin(form -> form.disable())
				.httpBasic(basic -> basic.disable())
				.addFilterBefore(new JwtAuthFilter(authenticationManager()), UsernamePasswordAuthenticationFilter.class);
		return http.build();
	}

	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration config = new CorsConfiguration();
		config.setAllowedOriginPatterns(List.of("*"));
		config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
		config.setAllowedHeaders(List.of("*"));
		config.setAllowCredentials(true);
		config.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", config);
		return source;
	}
}