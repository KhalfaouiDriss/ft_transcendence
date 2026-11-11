import { ApiClient } from './api';
import type { ApiResponse } from './room.service';
import type { QuestionBroadcastEvent, ScoreboardBroadcastEvent } from './stomp.service';

export interface GameStateResponse {
  gameId: string;
  roomCode: string;
  status: string;
  currentQuestionIndex: number;
  totalQuestions: number;
  currentQuestion: QuestionBroadcastEvent['question'] | null;
  timeRemainingSeconds: number | null;
  hasUserAnsweredCurrentQuestion: boolean;
  userSelectedAnswerId?: string | null;
  currentQuestionRevealed?: boolean;
  correctAnswerId?: string | null;
  playerScores: ScoreboardBroadcastEvent['playerScores'];
}

export interface GameSnapshot {
  game: GameStateResponse;
  live: QuestionBroadcastEvent | null;
  requestedAt: number;
}

export const GameService = {
  async getSnapshot(roomCode: string, signal?: AbortSignal): Promise<GameSnapshot> {
    const endpoint = `/rooms/${encodeURIComponent(roomCode)}/game`;
    // These endpoints are separate backend snapshots. Never combine answer
    // metadata from one question with timing/content from another question.
    for (let attempt = 0; attempt < 3; attempt++) {
      const requestedAt = Date.now();
      const [persisted, liveResponse] = await Promise.all([
        ApiClient.get<ApiResponse<GameStateResponse>>(endpoint, { signal, timeout: 10000 }),
        ApiClient.get<ApiResponse<QuestionBroadcastEvent | null>>(`${endpoint}/live`, { signal, timeout: 10000 }).catch(() => null),
      ]);
      const game = persisted.data;
      if (!game) throw new Error('The game is no longer available.');
      const live = liveResponse?.data ?? null;
      if (game.status === 'FINISHED' || !live || (
        live.questionIndex === game.currentQuestionIndex && live.question?.id === game.currentQuestion?.id
      )) return { game, live, requestedAt };
    }
    throw new Error('The question changed while restoring the game. Please retry.');
  },
};
