package com.quizgame.backend.common.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Central configuration binding for all custom "app.*" properties.
 * Replaces scattered @Value annotations with type-safe access.
 */
@Component
@ConfigurationProperties(prefix = "app")
@Getter
@Setter
public class AppProperties {

    private Jwt jwt = new Jwt();
    private Mail mail = new Mail();

    private Ai ai = new Ai();
    private Game game = new Game();
    private OAuth oauth = new OAuth();
    private WebSocket websocket = new WebSocket();

    @Getter
    @Setter
    public static class Jwt {
        private String secret;
        private long accessTokenExpirationMs;
        private long refreshTokenExpirationMs;
        private boolean cookieSecure = false;
    }

    @Getter
    @Setter
    public static class Mail {
        private String fromAddress;
        private int verificationCodeExpirationMinutes = 15;
    }

    @Getter
    @Setter
    public static class Ai {
        private String baseUrl;
        private String internalSecret;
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
        private String frontendRedirectUrl = "http://localhost:3000/oauth/callback";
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
