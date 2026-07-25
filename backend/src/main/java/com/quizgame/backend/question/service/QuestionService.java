package com.quizgame.backend.question.service;

import com.quizgame.backend.category.entity.Category;
import com.quizgame.backend.question.entity.Question;
import com.quizgame.backend.question.entity.QuestionSource;
import com.quizgame.backend.question.repository.QuestionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class QuestionService {

    private static final Logger log = LoggerFactory.getLogger(QuestionService.class);
    private final QuestionRepository questionRepository;

    public QuestionService(QuestionRepository questionRepository) {
        this.questionRepository = questionRepository;
    }

    @Transactional(readOnly = true)
    public List<Question> getRandomQuestions(Category category, int count) {
        List<Question> questions = List.of();
        if (category != null) {
            questions = questionRepository.findRandomQuestionsByCategoryAndSource(
                    category.getId(),
                    QuestionSource.PREDEFINED.name(),
                    count
            );
        }

        if (questions.size() < count) {
            log.info("Requested {} questions for category {}, but found {}. Fallback to general predefined questions.",
                    count, category != null ? category.getName() : "None", questions.size());
            questions = questionRepository.findRandomQuestionsBySource(
                    QuestionSource.PREDEFINED.name(),
                    count
            );
        }

        if (questions.isEmpty()) {
            throw new IllegalStateException("No questions available in the database to start the game.");
        }

        return questions;
    }
}
