package com.quizgame.backend.common.config;

import lombok.Getter;
import lombok.Setter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.validation.annotation.Validated;

import java.util.ArrayList;
import java.util.List;

/**
 * Central configuration binding for all custom "app.*" properties.
 * Replaces scattered @Value annotations with type-safe access.
 */
@Component
@ConfigurationProperties(prefix = "app")
@Validated
@Getter
@Setter
public class AppProperties {

    private Security security = new Security();
    private Mail mail = new Mail();
    @Valid
    private Auth auth = new Auth();

    private Ai ai = new Ai();
    private Game game = new Game();
    private OAuth oauth = new OAuth();
    private WebSocket websocket = new WebSocket();

    @Getter
    @Setter
    public static class Security {
        private boolean cookieSecure = true;
        private List<String> allowedOrigins = new ArrayList<>(List.of("https://localhost:3000"));
    }

    @Getter
    @Setter
    public static class Mail {
        private String fromAddress;
        private int verificationCodeExpirationMinutes = 15;
    }

    @Getter
    @Setter
    public static class Auth {
        @NotBlank
        @Size(min = 32)
        private String codeHmacSecret;
        @Min(1)
        private int maxCodeAttempts = 5;
        @Min(1)
        private int resendCooldownSeconds = 60;
        @Min(1)
        private int pendingTwoFactorMaxAttempts = 5;
        @Min(1)
        private int codeIssueLimit = 3;
        @Min(1)
        private int codeIssueClientLimit = 20;
        @Min(1)
        private int registrationAttemptLimit = 20;
        @Min(1)
        private int registrationAttemptWindowMinutes = 60;
        @Min(1)
        private int loginLimit = 10;
        @Min(1)
        private int loginClientLimit = 50;
        @Min(1)
        private int verificationLimit = 10;
        @Min(1)
        private int verificationClientLimit = 30;
        @Min(1)
        private int rateWindowMinutes = 15;
        @Min(1)
        private int clientIssueWindowMinutes = 60;
    }

    @Getter
    @Setter
    public static class Ai {
        private String baseUrl;
    }

    @Getter
    @Setter
    public static class Game {
        private int questionsPerGame;
        private int pointsPerCorrectAnswer;
        private int answerTimeLimitSeconds;
    }

    @Getter
    @Setter
    public static class OAuth {
        private String frontendRedirectUrl = "https://localhost:3000/home";
    }

    @Getter
    @Setter
    public static class WebSocket {
        private boolean useExternalBroker = true;
        private String relayHost = "localhost";
        private int relayPort = 61613;
        private String clientLogin = "guest";
        private String clientPasscode = "guest";
        private String systemLogin = "guest";
        private String systemPasscode = "guest";
    }
}
