import { ApiClient } from './api';
import { User, PlayerStats, MatchHistory, MatchResults, PersonalStats, Achievement, UpdateProfileRequest, ChangePasswordRequest } from '@/types';
import type { GameStateResponse } from './game.service';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
  };
}

function validateResults(results: MatchResults): MatchResults {
  if (!results.gameId || !results.players.length) throw new Error('No match results were found.');
  const ids = new Set<string>();
  const ranks = new Set<number>();
  for (const player of results.players) {
    if (!player.id || ids.has(player.id.toLowerCase()) || !Number.isFinite(player.score) || player.score < 0 ||
      !Number.isInteger(player.rank) || player.rank < 1 || player.rank > results.players.length || ranks.has(player.rank)) {
      throw new Error('The server returned invalid match results.');
    }
    ids.add(player.id.toLowerCase());
    ranks.add(player.rank);
  }
  return { ...results, players: [...results.players].sort((a, b) => a.rank - b.rank) };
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

  async getMatchResults(gameId: string, userId: string, signal?: AbortSignal): Promise<MatchResults> {
    const identifier = gameId.trim();
    const options = { signal, timeout: 10000 };
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
    if (!isUuid) {
      const roomCode = identifier.toUpperCase();
      const response = await ApiClient.get<ApiResponse<GameStateResponse>>(`/rooms/${encodeURIComponent(roomCode)}/game`, options);
      const game = response.data;
      if (!game || game.roomCode?.toUpperCase() !== roomCode) throw new Error('No results were found for this match.');
      if (game.status !== 'FINISHED') throw new Error('This match has not finished yet. Please retry shortly.');
      return validateResults({
        gameId: game.gameId,
        players: [...game.playerScores].sort((a, b) => b.score - a.score).map((player, index) => ({
          id: player.userId, nickname: player.nickname || 'Player', avatarUrl: player.avatarUrl || '',
          score: player.score, rank: index + 1,
        })),
      });
    }
    const response = await ApiClient.get<ApiResponse<MatchHistory[]>>(`/users/${encodeURIComponent(userId)}/matches`, options);
    const match = response.data.find((candidate) => candidate.id.toLowerCase() === identifier.toLowerCase());
    // This existing endpoint only returns ten recent matches. Do not substitute
    // the latest game when an older requested match is outside that window.
    if (!match) throw new Error('This match is not available in your recent match history.');
    return validateResults({
      gameId: match.id,
      players: (match.opponents || []).map((player) => ({
        // History has no opponent IDs. The server's userRank identifies our
        // result even if our nickname changed; other IDs are local rendering keys.
        id: player.rank === match.userRank ? userId : `opponent-${match.id}-${player.rank}`,
        nickname: player.name || 'Player', avatarUrl: player.avatar || '', score: player.score, rank: player.rank,
      })),
    });
  },

  async getMatchPersonalStats(gameId: string, signal?: AbortSignal): Promise<PersonalStats> {
    const res = await ApiClient.get<ApiResponse<PersonalStats>>(`/users/me/matches/${encodeURIComponent(gameId)}/stats`, { signal, timeout: 10000 });
    return res.data;
  },
};
