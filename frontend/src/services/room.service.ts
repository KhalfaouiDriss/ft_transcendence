import { ApiClient } from './api';
import { QuizRoom } from '@/types';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface Page<T> {
  content: T[];
  pageable: any;
  last: boolean;
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
  first: boolean;
  numberOfElements: number;
  empty: boolean;
}

export const RoomService = {
  async getPublicRooms(page = 0, size = 10): Promise<QuizRoom[]> {
    const res = await ApiClient.get<ApiResponse<Page<QuizRoom>>>(`/rooms?page=${page}&size=${size}`);
    return res.data.content;
  },

  async createRoom(roomData: Partial<QuizRoom>): Promise<QuizRoom> {
    const res = await ApiClient.post<ApiResponse<QuizRoom>>('/rooms', roomData);
    return res.data;
  },

  async getRoomDetails(code: string): Promise<QuizRoom> {
    const res = await ApiClient.get<ApiResponse<QuizRoom>>(`/rooms/${code}`);
    return res.data;
  },

  async joinRoom(code: string): Promise<QuizRoom> {
    const res = await ApiClient.post<ApiResponse<QuizRoom>>(`/rooms/${code}/join`);
    return res.data;
  },

  async leaveRoom(code: string): Promise<void> {
    await ApiClient.post<ApiResponse<void>>(`/rooms/${code}/leave`);
  },

  async toggleReady(code: string): Promise<QuizRoom> {
    const res = await ApiClient.post<ApiResponse<QuizRoom>>(`/rooms/${code}/ready`);
    return res.data;
  },

  async startGame(code: string): Promise<QuizRoom> {
    const res = await ApiClient.post<ApiResponse<QuizRoom>>(`/rooms/${code}/start`);
    return res.data;
  },

  async getActiveRoom(): Promise<QuizRoom | null> {
    try {
      const res = await ApiClient.get<ApiResponse<QuizRoom>>('/rooms/active');
      return res.data || null;
    } catch (e) {
      return null;
    }
  },

  async disbandRoom(code: string): Promise<void> {
    await ApiClient.delete<ApiResponse<void>>(`/rooms/${code}`);
  }
};
