package com.quizgame.backend.room.dto;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomDto {
    private UUID id;
    private String code;
    private UUID hostId;
    private String hostNickname;
    private String type;
    private String status;
    private boolean isPublic;
    private int minPlayers;
    private int playerCount;
    private Long categoryId;
    private String categoryName;
    private List<RoomParticipantDto> participants;
    private LocalDateTime createdAt;
}
