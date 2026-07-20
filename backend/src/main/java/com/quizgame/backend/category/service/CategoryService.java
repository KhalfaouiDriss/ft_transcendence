package com.quizgame.backend.category.service;

import com.quizgame.backend.category.dto.CategoryResponse;
import com.quizgame.backend.category.entity.Category;
import com.quizgame.backend.category.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getCategoryTree() {
        List<Category> rootCategories = categoryRepository.findByParentIsNull();
        return rootCategories.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    private CategoryResponse toDto(Category category) {
        return CategoryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .slug(category.getSlug())
                .subcategories(category.getSubcategories().stream()
                        .map(this::toDto)
                        .collect(Collectors.toList()))
                .build();
    }
}
