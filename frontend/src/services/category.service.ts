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
  {
    id: 1,
    name: 'Science',
    slug: 'science',
    subcategories: [
      { id: 8, name: 'Physics', slug: 'physics', subcategories: [] },
      { id: 9, name: 'Chemistry', slug: 'chemistry', subcategories: [] },
      { id: 10, name: 'Biology', slug: 'biology', subcategories: [] },
      { id: 11, name: 'Astronomy', slug: 'astronomy', subcategories: [] },
    ],
  },
  {
    id: 2,
    name: 'History',
    slug: 'history',
    subcategories: [
      { id: 12, name: 'Ancient History', slug: 'ancient-history', subcategories: [] },
      { id: 13, name: 'World War II', slug: 'world-war-ii', subcategories: [] },
      { id: 14, name: 'Modern History', slug: 'modern-history', subcategories: [] },
      { id: 15, name: 'African History', slug: 'african-history', subcategories: [] },
    ],
  },
  {
    id: 3,
    name: 'Geography',
    slug: 'geography',
    subcategories: [
      { id: 16, name: 'World Capitals', slug: 'world-capitals', subcategories: [] },
      { id: 17, name: 'Countries & Flags', slug: 'countries-flags', subcategories: [] },
      { id: 18, name: 'Rivers & Mountains', slug: 'rivers-mountains', subcategories: [] },
      { id: 19, name: 'Maps', slug: 'maps', subcategories: [] },
    ],
  },
  {
    id: 4,
    name: 'Technology',
    slug: 'technology',
    subcategories: [
      { id: 20, name: 'Programming', slug: 'programming', subcategories: [] },
      { id: 21, name: 'Artificial Intelligence', slug: 'artificial-intelligence', subcategories: [] },
      { id: 22, name: 'Internet & Web', slug: 'internet-web', subcategories: [] },
      { id: 23, name: 'Gadgets', slug: 'gadgets', subcategories: [] },
    ],
  },
  {
    id: 5,
    name: 'Sports',
    slug: 'sports',
    subcategories: [
      { id: 24, name: 'Football', slug: 'football', subcategories: [] },
      { id: 25, name: 'Basketball', slug: 'basketball', subcategories: [] },
      { id: 26, name: 'Olympics', slug: 'olympics', subcategories: [] },
      { id: 27, name: 'Tennis', slug: 'tennis', subcategories: [] },
    ],
  },
  {
    id: 6,
    name: 'Entertainment',
    slug: 'entertainment',
    subcategories: [
      { id: 28, name: 'Movies', slug: 'movies', subcategories: [] },
      { id: 29, name: 'Music', slug: 'music', subcategories: [] },
      { id: 30, name: 'Video Games', slug: 'video-games', subcategories: [] },
      { id: 31, name: 'Television', slug: 'television', subcategories: [] },
    ],
  },
  {
    id: 7,
    name: 'General Knowledge',
    slug: 'general-knowledge',
    subcategories: [
      { id: 32, name: 'Trivia', slug: 'trivia', subcategories: [] },
      { id: 33, name: 'Logic Puzzles', slug: 'logic-puzzles', subcategories: [] },
      { id: 34, name: 'Famous People', slug: 'famous-people', subcategories: [] },
    ],
  },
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
