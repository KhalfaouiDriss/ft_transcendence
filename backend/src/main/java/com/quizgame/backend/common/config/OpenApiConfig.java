package com.quizgame.backend.common.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * OpenAPI / Swagger configuration.
 *
 * Defines the API metadata displayed in the Swagger UI and
 * documents the server-side session cookie used by authenticated endpoints.
 */
@Configuration
public class OpenApiConfig {

	private static final String SECURITY_SCHEME_NAME = "Session Cookie";

	@Bean
	public OpenAPI quizGameOpenAPI() {
		return new OpenAPI()
				.info(new Info()
						.title("Quiz Game API")
						.description("Multiplayer Quiz Game — REST API documentation. "
								+ "Authentication uses the JSESSIONID cookie. Mutating requests also require "
								+ "the XSRF-TOKEN value in the X-XSRF-TOKEN header.")
						.version("0.1.0")
						.contact(new Contact()
								.name("Quiz Game Team")))
				.addSecurityItem(new SecurityRequirement()
						.addList(SECURITY_SCHEME_NAME))
				.components(new Components()
						.addSecuritySchemes(SECURITY_SCHEME_NAME,
								new SecurityScheme()
										.name("JSESSIONID")
										.in(SecurityScheme.In.COOKIE)
										.type(SecurityScheme.Type.APIKEY)
										.description("Created automatically after a successful login")));
	}
}
