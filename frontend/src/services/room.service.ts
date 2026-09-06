import { ApiClient } from './api';
import { QuizRoom, Player } from '@/types';

export const normalizeRoomCode = (code: string): string => code.trim().toUpperCase();

export const mapRoomParticipantToPlayer = (p: any, hostId?: string): Player => {
  const pId = p.userId || p.id;
  return {
    id: pId,
    nickname: p.nickname || p.userNickname || 'Player',
    avatarUrl: p.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${pId || 'default'}`,
    score: p.score || 0,
    isReady: Boolean(p.isReady ?? p.ready ?? false),
    isHost: Boolean(p.isHost ?? (pId && hostId && String(pId).toLowerCase() === String(hostId).toLowerCase())),
  };
};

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
    const res = await ApiClient.get<ApiResponse<QuizRoom>>(`/rooms/${encodeURIComponent(normalizeRoomCode(code))}`);
    return res.data;
  },

  async roomExists(code: string): Promise<boolean> {
    const res = await ApiClient.get<ApiResponse<boolean>>(`/rooms/${encodeURIComponent(normalizeRoomCode(code))}/exists`);
    return res.data === true;
  },

  async joinRoom(code: string): Promise<QuizRoom> {
    const res = await ApiClient.post<ApiResponse<QuizRoom>>(`/rooms/${encodeURIComponent(normalizeRoomCode(code))}/join`);
    return res.data;
  },

  async leaveRoom(code: string): Promise<void> {
    await ApiClient.post<ApiResponse<void>>(`/rooms/${encodeURIComponent(normalizeRoomCode(code))}/leave`);
  },

  async toggleReady(code: string): Promise<QuizRoom> {
    const res = await ApiClient.post<ApiResponse<QuizRoom>>(`/rooms/${encodeURIComponent(normalizeRoomCode(code))}/ready`);
    return res.data;
  },

  async startGame(code: string): Promise<QuizRoom> {
    const res = await ApiClient.post<ApiResponse<QuizRoom>>(`/rooms/${encodeURIComponent(normalizeRoomCode(code))}/start`);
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
    await ApiClient.delete<ApiResponse<void>>(`/rooms/${encodeURIComponent(normalizeRoomCode(code))}`);
  }
};
