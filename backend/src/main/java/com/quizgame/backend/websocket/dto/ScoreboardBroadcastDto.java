package com.quizgame.backend.websocket.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.quizgame.backend.game.dto.GamePlayerScoreDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScoreboardBroadcastDto {
    private int questionIndex;
    private UUID correctAnswerId;
    private String correctAnswerContent;
    private List<GamePlayerScoreDto> playerScores;

    @JsonProperty("isFinal")
    private boolean isFinal;
}
