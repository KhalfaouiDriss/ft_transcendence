package com.quizgame.backend.question.repository;

import com.quizgame.backend.question.entity.Question;
import com.quizgame.backend.question.entity.QuestionSource;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface QuestionRepository extends JpaRepository<Question, UUID> {

    @Query(nativeQuery = true, value = """
        SELECT * FROM questions q 
        WHERE (:categoryId IS NULL OR q.category_id = :categoryId) 
          AND q.source = :source
        ORDER BY RANDOM() 
        LIMIT :count
    """)
    List<Question> findRandomQuestionsByCategoryAndSource(
            @Param("categoryId") Long categoryId,
            @Param("source") String source,
            @Param("count") int count
    );

    @Query(nativeQuery = true, value = """
        SELECT * FROM questions q 
        WHERE q.source = :source
        ORDER BY RANDOM() 
        LIMIT :count
    """)
    List<Question> findRandomQuestionsBySource(
            @Param("source") String source,
            @Param("count") int count
    );
}
