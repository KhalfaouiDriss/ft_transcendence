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
        private boolean cookieSecure;
        private List<String> allowedOrigins;
    }

    @Getter
    @Setter
    public static class Mail {
        private String fromAddress;
        private int verificationCodeExpirationMinutes;
    }

    @Getter
    @Setter
    public static class Auth {
        @NotBlank
        @Size(min = 32)
        private String codeHmacSecret;
        @Min(1)
        private int maxCodeAttempts;
        @Min(1)
        private int pendingTwoFactorMaxAttempts;
        @Min(1)
        private int codeIssueLimit;
        @Min(1)
        private int passwordResetIssueLimit;
        @Min(1)
        private int codeIssueClientLimit;
        @Min(1)
        private int registrationAttemptLimit;
        @Min(1)
        private int registrationAttemptWindowSeconds;
        @Min(1)
        private int loginLimit;
        @Min(1)
        private int loginClientLimit;
        @Min(1)
        private int verificationLimit;
        @Min(1)
        private int verificationClientLimit;
        @Min(1)
        private int unverifiedUserRetentionDays;
        @Min(1)
        private int rateWindowSeconds;
        @Min(1)
        private int clientIssueWindowSeconds;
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
        private String frontendRedirectUrl;
    }

    @Getter
    @Setter
    public static class WebSocket {
        private boolean useExternalBroker;
        private String relayHost;
        private int relayPort;
        private String clientLogin;
        private String clientPasscode;
        private String systemLogin;
        private String systemPasscode;
    }
}
