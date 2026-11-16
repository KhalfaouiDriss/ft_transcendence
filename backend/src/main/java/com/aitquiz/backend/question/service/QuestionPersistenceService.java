package com.aitquiz.backend.question.service;

import com.aitquiz.backend.ai.dto.GeneratedAnswerDto;
import com.aitquiz.backend.ai.dto.GeneratedQuestionDto;
import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.question.entity.Answer;
import com.aitquiz.backend.question.entity.Question;
import com.aitquiz.backend.question.repository.AnswerRepository;
import com.aitquiz.backend.question.repository.QuestionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class QuestionPersistenceService {

    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;

    public QuestionPersistenceService(QuestionRepository questionRepository,
                                      AnswerRepository answerRepository) {
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
    }

    @Transactional
    public List<Question> storeQuestions(Category category, List<GeneratedQuestionDto> generatedQuestions) {
        List<Question> savedQuestions = new ArrayList<>(generatedQuestions.size());

        for (GeneratedQuestionDto dto : generatedQuestions) {
            Question question = Question.builder()
                    .content(dto.content().trim())
                    .category(category)
                    .answers(new ArrayList<>())
                    .build();

            question = questionRepository.save(question);

            for (GeneratedAnswerDto answerDto : dto.answers()) {
                Answer answer = answerRepository.save(Answer.builder()
                        .question(question)
                        .content(answerDto.content())
                        .isCorrect(answerDto.isCorrect())
                        .build());
                question.getAnswers().add(answer);
            }
            savedQuestions.add(question);
        }

        return savedQuestions;
    }
}
