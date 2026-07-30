package com.quizgame.backend.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AchievementDto {
    private String id;
    private String name;
    private String description;
    private String icon;
    private String bgImage;
    private String unlockedAt;
}
