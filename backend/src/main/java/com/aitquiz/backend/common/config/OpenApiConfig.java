package com.aitquiz.backend.common.config;

import com.aitquiz.backend.common.dto.ApiResponse;
import com.fasterxml.jackson.core.type.TypeReference;
import io.swagger.v3.core.converter.AnnotatedType;
import io.swagger.v3.core.converter.ModelConverters;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springdoc.core.customizers.OperationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.web.method.HandlerMethod;

import java.util.List;
import java.util.Map;

/**
 * OpenAPI / Swagger configuration.
 *
 * Defines the API metadata displayed in the Swagger UI and
 * documents the server-side session cookie used by authenticated endpoints.
 */
@Configuration
@Profile("dev")
public class OpenApiConfig {

	private static final String SECURITY_SCHEME_NAME = "Session Cookie";
	private static final String UNAUTHORIZED_RESPONSE = "#/components/responses/Unauthorized";
	private static final Map<String, String> API_TAGS = Map.of(
			"AuthController", "Authentication",
			"TwoFactorController", "Two-Factor Authentication",
			"CategoryController", "Categories",
			"GameController", "Game",
			"LeaderboardController", "Leaderboard",
			"RoomController", "Rooms",
			"UserController", "Users");

	/**
	 * Keeps endpoint documentation derived from the Spring MVC mappings in the
	 * controllers. Only cross-cutting OpenAPI metadata belongs here; endpoint
	 * behavior remains documented by the route, Java types, and validation rules.
	 */
	@Bean
	public OperationCustomizer operationCustomizer() {
		return (operation, handlerMethod) -> {
			String controllerName = handlerMethod.getBeanType().getSimpleName();
			String tag = API_TAGS.get(controllerName);
			if (tag != null) {
				operation.setTags(List.of(tag));
			}

			if ("AuthController".equals(controllerName)) {
				// AuthController contains the permitAll endpoints. All other API
				// operations inherit the global session-cookie requirement.
				operation.setSecurity(List.of());
			}

			if (operation.getSummary() == null) {
				operation.setSummary(toSummary(handlerMethod));
			}
			return operation;
		};
	}

	private static String toSummary(HandlerMethod handlerMethod) {
		String methodName = handlerMethod.getMethod().getName()
				.replaceAll("([a-z])([A-Z])", "$1 $2")
				.replace('_', ' ');
		return Character.toUpperCase(methodName.charAt(0)) + methodName.substring(1);
	}

	@Bean
	public OpenApiCustomizer errorResponsesCustomizer() {
		return openApi -> {
			var errorType = new AnnotatedType(new TypeReference<ApiResponse<Void>>() {}.getType())
					.resolveAsRef(true);
			var errorSchema = ModelConverters.getInstance().resolveAsResolvedSchema(errorType);
			errorSchema.referencedSchemas.forEach(openApi.getComponents()::addSchemas);
			openApi.getComponents().addResponses("Unauthorized",
					new io.swagger.v3.oas.models.responses.ApiResponse()
							.description("Authentication required")
							.content(new Content().addMediaType("application/json",
									new MediaType().schema(errorSchema.schema))));

			openApi.getPaths().forEach((path, item) -> {
				if (!path.startsWith("/api/v1/")) {
					return;
				}
				item.readOperations().forEach(operation -> {
					// An empty operation security list overrides the global session requirement.
					var security = operation.getSecurity() != null ? operation.getSecurity() : openApi.getSecurity();
					if (security != null && security.stream().anyMatch(requirement -> requirement.containsKey(SECURITY_SCHEME_NAME))) {
						operation.getResponses().putIfAbsent("401",
								new io.swagger.v3.oas.models.responses.ApiResponse().$ref(UNAUTHORIZED_RESPONSE));
					}
					// Only supply schemas for errors explicitly documented on this operation.
					operation.getResponses().forEach((status, response) -> {
						if (status.matches("[45]\\d{2}") && response.get$ref() == null) {
							response.setContent(new Content().addMediaType("application/json",
									new MediaType().schema(errorSchema.schema)));
						}
					});
				});
			});
		};
	}

	@Bean
	public OpenAPI aitQuizOpenAPI() {
		return new OpenAPI()
				.info(new Info()
						.title("AitQuiz API")
						.description("Multiplayer AitQuiz — REST API documentation. "
								+ "Authentication uses the JSESSIONID cookie. Mutating requests also require "
								+ "the XSRF-TOKEN value in the X-XSRF-TOKEN header.")
						.version("0.1.0")
						.contact(new Contact()
								.name("AitQuiz Team")))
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
