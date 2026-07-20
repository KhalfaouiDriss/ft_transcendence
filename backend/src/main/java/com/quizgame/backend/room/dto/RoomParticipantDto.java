package com.quizgame.backend.room.dto;

import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomParticipantDto {
    private UUID userId;
    private String nickname;
    private String avatarUrl;
    private boolean isReady;
    private LocalDateTime joinedAt;
}
