import { ApiClient } from './api';
import { LeaderboardPlayer } from '@/types';

// The exact structure returned by the backend
interface BackendLeaderboardResponse {
  success: boolean;
  data: {
    totalPages: number;
    totalElements: number;
    content: Array<{
      rank: number;
      id: string;
      nickname: string;
      avatarUrl: string;
      score: number;
      totalWins: number;
      gamesPlayed: number;
      accuracy: number;
    }>;
  };
}

export const LeaderboardAPI = {
  getLeaderboard: async (params: { page: number, limit: number, search?: string, sort?: string, category?: string }) => {
    // Spring Boot Pagination is 0-indexed
    const pageIndex = Math.max(0, params.page - 1);
    
    const queryParams = new URLSearchParams();
    queryParams.append('page', pageIndex.toString());
    queryParams.append('size', params.limit.toString());
    
    // Map frontend sort values to backend properties
    if (params.sort) {
      if (params.sort === 'rank') queryParams.append('sortBy', 'score');
      if (params.sort === 'accuracy') queryParams.append('sortBy', 'accuracy');
      if (params.sort === 'games') queryParams.append('sortBy', 'games');
    }

    if (params.search) {
      queryParams.append('search', params.search);
    }

    if (params.category && params.category !== 'all') {
      queryParams.append('category', params.category);
    }

    try {
      const query = queryParams.toString();
      const res = await ApiClient.get<BackendLeaderboardResponse>(`/leaderboard?${query}`);
      
      // Handle error or empty response
      if (!res || !res.success || !res.data || !res.data.content) {
        return { data: [], totalPages: 1 };
      }

      // Map backend data to frontend component model
      const transformedPlayers: LeaderboardPlayer[] = res.data.content.map((p, index) => ({
        rank: p.rank > 0 ? p.rank : (pageIndex * params.limit) + index + 1, // Fallback if rank is 0
        nickname: p.nickname || 'Unknown',
        username: `@${(p.nickname || 'user').toLowerCase().replace(/\s+/g, '')}`,
        avatarUrl: p.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.id}`,
        score: p.score || 0,
        accuracy: Math.round(p.accuracy || 0),
        gamesPlayed: p.gamesPlayed || 0,
        movementType: (p as any).movementType || 'same', 
        movementValue: (p as any).movementValue || 0,
        category: 'all',
        timeframe: 'all-time'
      }));

      return { 
        data: transformedPlayers, 
        totalPages: res.data.totalPages === 0 ? 1 : res.data.totalPages 
      };
    } catch (error) {
      console.error("Failed to fetch leaderboard:", error);
      return { data: [], totalPages: 1 };
    }
  },
  
  getMyPosition: async () => {
    try {
      const res = await ApiClient.get<any>('/users/me');
      if (res && res.success && res.data) {
        const p = res.data;
        return {
          rank: p.globalRank || 0,
          nickname: p.nickname,
          username: `@${(p.nickname || 'user').toLowerCase()}`,
          avatarUrl: p.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.id}`,
          score: p.score || 0,
          accuracy: 0,
          gamesPlayed: 0,
          movementType: 'same' as const,
          movementValue: 0,
          category: 'all',
          timeframe: 'all-time'
        } as LeaderboardPlayer;
      }
      return null;
    } catch (e) {
      return null;
    }
  }
};
