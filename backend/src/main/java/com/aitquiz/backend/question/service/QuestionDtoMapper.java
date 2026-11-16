package com.aitquiz.backend.question.service;

import com.aitquiz.backend.question.dto.AnswerOptionDto;
import com.aitquiz.backend.question.dto.QuestionDto;
import com.aitquiz.backend.question.entity.Question;
import org.springframework.stereotype.Component;

@Component
public class QuestionDtoMapper {

	public QuestionDto toDto(Question question) {
		return QuestionDto.builder()
				.id(question.getId())
				.content(question.getContent())
				.answers(question.getAnswers().stream()
						.map(answer -> AnswerOptionDto.builder()
								.id(answer.getId())
								.content(answer.getContent())
								.build())
						.toList())
				.build();
	}
}
