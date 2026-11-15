package com.aitquiz.backend.room.service;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.category.repository.CategoryRepository;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class RoomCategoryResolver {

	private final CategoryRepository categoryRepository;

	public RoomCategoryResolver(CategoryRepository categoryRepository) {
		this.categoryRepository = categoryRepository;
	}

	public Category resolve(String value) {
		if (value == null || value.isBlank())
			return null;

		String cleanValue = value.trim();
		String lowerValue = cleanValue.toLowerCase(Locale.ROOT);
		String slugValue = lowerValue.replace(" ", "-");
		return categoryRepository
				.findBySlugIgnoreCaseOrNameIgnoreCase(cleanValue, cleanValue)
				.or(() -> categoryRepository.findBySlugIgnoreCaseOrNameIgnoreCase(slugValue, slugValue))
				.or(() -> categoryRepository.findAll().stream()
						.filter(category -> category.getName().equalsIgnoreCase(cleanValue)
								|| category.getSlug().equalsIgnoreCase(slugValue)
								|| category.getName().toLowerCase(Locale.ROOT).contains(lowerValue)
								|| lowerValue.contains(category.getName().toLowerCase(Locale.ROOT)))
						.findFirst())
				.orElse(null);
	}
}
