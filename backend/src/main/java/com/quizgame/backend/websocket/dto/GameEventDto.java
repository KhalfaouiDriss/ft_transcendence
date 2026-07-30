package com.quizgame.backend.websocket.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameEventDto<T> {
    private GameEventType type;
    private String roomCode;
    private T payload;
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();
}
