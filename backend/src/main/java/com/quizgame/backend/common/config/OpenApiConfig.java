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
 * registers a "Bearer JWT" security scheme so that authenticated
 * endpoints can be tested directly from the browser.
 */
@Configuration
public class OpenApiConfig {

	private static final String SECURITY_SCHEME_NAME = "Bearer JWT";

	@Bean
	public OpenAPI quizGameOpenAPI() {
		return new OpenAPI()
				.info(new Info()
						.title("Quiz Game API")
						.description("Multiplayer Quiz Game — REST API documentation. "
								+ "Use the **Authorize** button to paste your JWT access token "
								+ "and test protected endpoints directly.")
						.version("0.1.0")
						.contact(new Contact()
								.name("Quiz Game Team")))
				.addSecurityItem(new SecurityRequirement()
						.addList(SECURITY_SCHEME_NAME))
				.components(new Components()
						.addSecuritySchemes(SECURITY_SCHEME_NAME,
								new SecurityScheme()
										.name(SECURITY_SCHEME_NAME)
										.type(SecurityScheme.Type.HTTP)
										.scheme("bearer")
										.bearerFormat("JWT")
										.description("Paste the **accessToken** returned by "
												+ "/api/v1/auth/login or /api/v1/auth/register")));
	}
}
