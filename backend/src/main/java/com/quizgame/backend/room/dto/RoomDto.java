package com.quizgame.backend.room.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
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
    private String name;
    private String category;
    private List<String> subcategories;

    @JsonProperty("isPrivate")
    private boolean isPrivate;

    private Integer maxPlayers;
    private int currentPlayersCount;
    private Integer questionCount;
    private UUID hostId;
    private List<RoomParticipantDto> players;
    private String status;
    private String code;

    private String hostNickname;
    private LocalDateTime createdAt;

    @JsonProperty("isPrivate")
    public boolean getIsPrivate() {
        return isPrivate;
    }

    @JsonProperty("isPrivate")
    public void setIsPrivate(boolean isPrivate) {
        this.isPrivate = isPrivate;
    }

    @JsonProperty("isPublic")
    public boolean isPublic() {
        return !isPrivate;
    }
}
