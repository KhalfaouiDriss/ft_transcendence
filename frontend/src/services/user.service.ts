import { ApiClient } from './api';
import { User, PlayerStats, MatchHistory, Achievement, UpdateProfileRequest, ChangePasswordRequest } from '@/types';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
  };
}

export const UserService = {
  async getMe(): Promise<User> {
    const res = await ApiClient.get<ApiResponse<User>>('/users/me');
    return res.data;
  },

  async updateMe(data: UpdateProfileRequest): Promise<User> {
    const res = await ApiClient.put<ApiResponse<User>>('/users/me', data);
    return res.data;
  },

  async changePassword(data: ChangePasswordRequest): Promise<string> {
    const res = await ApiClient.put<ApiResponse<string>>('/users/me/password', data);
    return res.data;
  },

  async deleteMe(): Promise<void> {
    await ApiClient.delete<ApiResponse<string>>('/users/me');
  },

  async getUserStats(userId: string): Promise<PlayerStats> {
    const res = await ApiClient.get<ApiResponse<PlayerStats>>(`/users/${userId}/stats`);
    return res.data;
  },

  async getUserMatches(userId: string): Promise<MatchHistory[]> {
    const res = await ApiClient.get<ApiResponse<MatchHistory[]>>(`/users/${userId}/matches`);
    return res.data;
  },

  async getUserAchievements(userId: string): Promise<Achievement[]> {
    const res = await ApiClient.get<ApiResponse<Achievement[]>>(`/users/${userId}/achievements`);
    return res.data;
  },

  async getMatchPersonalStats(gameId: string): Promise<any> {
    const res = await ApiClient.get<ApiResponse<any>>(`/users/me/matches/${gameId}/stats`);
    return res.data;
  },
};
