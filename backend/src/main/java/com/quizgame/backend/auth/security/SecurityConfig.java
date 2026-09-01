package com.quizgame.backend.auth.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.quizgame.backend.auth.oauth.FortyTwoOAuthHandler;
import com.quizgame.backend.common.config.AppProperties;
import com.quizgame.backend.common.dto.ApiResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.session.SessionRegistryImpl;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.client.web.HttpSessionOAuth2AuthorizationRequestRepository;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.RegisterSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.DelegatingSecurityContextRepository;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.session.HttpSessionEventPublisher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.security.SecureRandom;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

	private final AppProperties appProperties;

	public SecurityConfig(AppProperties appProperties) {
		this.appProperties = appProperties;
	}

	@Bean
	public SecurityContextRepository securityContextRepository() {
		return new DelegatingSecurityContextRepository(
				new RequestAttributeSecurityContextRepository(),
				new HttpSessionSecurityContextRepository());
	}

	@Bean
	public SessionRegistry sessionRegistry() {
		return new SessionRegistryImpl();
	}

	@Bean
	public SessionAuthenticationStrategy sessionAuthenticationStrategy(SessionRegistry sessionRegistry) {
		return new CompositeSessionAuthenticationStrategy(List.of(
				new ChangeSessionIdAuthenticationStrategy(),
				new RegisterSessionAuthenticationStrategy(sessionRegistry)));
	}

	@Bean
	public HttpSessionEventPublisher httpSessionEventPublisher() {
		return new HttpSessionEventPublisher();
	}

	@Bean
	public CookieCsrfTokenRepository csrfTokenRepository() {
		CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
		repository.setCookieCustomizer(cookie -> cookie
				.path("/")
				.sameSite("Lax")
				.secure(appProperties.getSecurity().isCookieSecure()));
		return repository;
	}

	@Bean
	public SecurityFilterChain securityFilterChain(
			HttpSecurity http,
			ObjectMapper objectMapper,
			FortyTwoOAuthHandler fortyTwoOAuthHandler,
			SecurityContextRepository securityContextRepository,
			SessionRegistry sessionRegistry,
			SessionAuthenticationStrategy sessionAuthenticationStrategy,
			CookieCsrfTokenRepository csrfTokenRepository) throws Exception {

		http
				.cors(cors -> cors.configurationSource(corsConfigurationSource()))
				.csrf(csrf -> csrf
						.csrfTokenRepository(csrfTokenRepository)
						.csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler())
						.ignoringRequestMatchers("/ws/**", "/ws-quiz/**"))
				.securityContext(context -> context.securityContextRepository(securityContextRepository))
				.sessionManagement(session -> session
						.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
						.sessionAuthenticationStrategy(sessionAuthenticationStrategy)
						.maximumSessions(-1)
						.sessionRegistry(sessionRegistry))
				.exceptionHandling(exceptions -> exceptions
						.defaultAuthenticationEntryPointFor((request, response, authException) -> {
							// Ensure API clients can recover from an unauthorized response with a valid CSRF cookie.
							csrfTokenRepository.loadDeferredToken(request, response).get();
							response.setStatus(HttpStatus.UNAUTHORIZED.value());
							response.setContentType(MediaType.APPLICATION_JSON_VALUE);
							objectMapper.writeValue(response.getWriter(),
									ApiResponse.error("UNAUTHORIZED", "Authentication required"));
						}, request -> request.getRequestURI().startsWith("/api/v1/")
								&& !request.getRequestURI().startsWith("/api/v1/auth/oauth/")))
				.authorizeHttpRequests(auth -> auth
						.requestMatchers(
								"/api/v1/auth/session",
								"/api/v1/auth/register",
								"/api/v1/auth/login",
								"/api/v1/auth/login/verify",
								"/api/v1/auth/verify-email",
								"/api/v1/auth/resend-verification",
								"/api/v1/auth/forgot-password",
								"/api/v1/auth/verify-reset-code",
								"/api/v1/auth/reset-password",
								"/api/v1/auth/oauth/**",
								"/actuator/health",
								"/swagger-ui/**",
								"/swagger-ui.html",
								"/v3/api-docs/**")
						.permitAll()
						.requestMatchers("/actuator/**").denyAll()
						.anyRequest().authenticated())
				.oauth2Login(oauth2 -> oauth2
						.authorizationEndpoint(auth -> auth
								.baseUri("/api/v1/auth/oauth")
								.authorizationRequestRepository(
										new HttpSessionOAuth2AuthorizationRequestRepository()))
						.redirectionEndpoint(redirect -> redirect
								.baseUri("/api/v1/auth/oauth/*/callback"))
						.successHandler(fortyTwoOAuthHandler))
				.logout(logout -> logout
						.logoutUrl("/api/v1/auth/logout")
						.deleteCookies("JSESSIONID")
						.logoutSuccessHandler((request, response, authentication) -> {
							CsrfToken token = csrfTokenRepository.generateToken(request);
							csrfTokenRepository.saveToken(token, request, response);
							response.setStatus(HttpStatus.OK.value());
							response.setContentType(MediaType.APPLICATION_JSON_VALUE);
							objectMapper.writeValue(response.getWriter(), ApiResponse.success("Logout successful."));
						})
						.permitAll())
				.formLogin(form -> form.disable())
				.httpBasic(basic -> basic.disable());

		return http.build();
	}

	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder(12, new SecureRandom());
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration config = new CorsConfiguration();
		config.setAllowedOrigins(appProperties.getSecurity().getAllowedOrigins());
		config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
		config.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN", "X-Requested-With"));
		config.setAllowCredentials(true);
		config.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", config);
		return source;
	}
}
