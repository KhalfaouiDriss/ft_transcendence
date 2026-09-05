import { ApiClient } from './api';

export interface Category {
  id: number;
  name: string;
  slug: string;
  subcategories: Category[];
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

const fallbackCategories: Category[] = [
  { id: 0, name: 'Science', slug: 'science', subcategories: [] },
  { id: 0, name: 'History', slug: 'history', subcategories: [] },
  { id: 0, name: 'Geography', slug: 'geography', subcategories: [] },
  { id: 0, name: 'Technology', slug: 'technology', subcategories: [] },
  { id: 0, name: 'Sports', slug: 'sports', subcategories: [] },
  { id: 0, name: 'Entertainment', slug: 'entertainment', subcategories: [] },
  { id: 0, name: 'General Knowledge', slug: 'general-knowledge', subcategories: [] },
];

export const CategoryService = {
  async getRootCategories(): Promise<Category[]> {
    try {
      const response = await ApiClient.get<ApiResponse<Category[]>>('/categories');
      return response.success && Array.isArray(response.data) && response.data.length > 0
        ? response.data
        : fallbackCategories;
    } catch {
      return fallbackCategories;
    }
  },
};
