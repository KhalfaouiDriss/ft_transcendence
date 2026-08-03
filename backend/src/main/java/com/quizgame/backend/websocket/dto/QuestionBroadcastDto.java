package com.quizgame.backend.websocket.dto;

import com.quizgame.backend.question.dto.QuestionDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuestionBroadcastDto {
    private int questionIndex;
    private int totalQuestions;
    private QuestionDto question;
    private int timeRemainingSeconds;
    private int timeLimitSeconds;
    private long questionStartedAtEpochMs;
}
