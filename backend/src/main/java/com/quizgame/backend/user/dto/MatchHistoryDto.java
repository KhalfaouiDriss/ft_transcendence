package com.quizgame.backend.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchHistoryDto {
    private String id;
    private String name;
    private String date;
    private Integer userRank;
    private List<MatchOpponentDto> opponents;
}
