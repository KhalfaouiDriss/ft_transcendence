package com.quizgame.backend.game.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GamePlayerScoreDto {
    private UUID userId;
    private String nickname;
    private String avatarUrl;
    private int score;
}
