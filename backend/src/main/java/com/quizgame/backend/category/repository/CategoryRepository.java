package com.quizgame.backend.category.repository;

import com.quizgame.backend.category.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
	List<Category> findByParentIsNull();

	Optional<Category> findBySlugIgnoreCaseOrNameIgnoreCase(String slug, String name);
}
