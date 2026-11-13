import type { Player, Question } from '@/types';
import type { GameSnapshot } from '@/services/game.service';
import type { QuestionBroadcastEvent, ScoreboardBroadcastEvent } from '@/services/stomp.service';

export interface GameTiming {
  deadlineMs: number;
  timeLimitSeconds: number;
}

export interface GameSessionState {
  phase: 'loading' | 'playing' | 'revealed' | 'finished' | 'terminated' | 'error';
  question: Question | null;
  players: Player[];
  timing: GameTiming | null;
  selectedOptionId: string | null;
  submission: 'idle' | 'submitting' | 'accepted' | 'uncertain';
  connected: boolean;
  syncing: boolean;
  showSyncStatus: boolean;
  error: string | null;
  announcement: string;
}

export const initialGameState: GameSessionState = {
  phase: 'loading', question: null, players: [], timing: null,
  selectedOptionId: null, submission: 'idle', connected: false,
  syncing: true, showSyncStatus: true, error: null, announcement: '',
};

export type GameAction =
  | { type: 'reset'; connected: boolean }
  | { type: 'connection'; connected: boolean }
  | { type: 'syncing'; silent?: boolean }
  | { type: 'snapshot'; snapshot: GameSnapshot; now: number; preservePending?: boolean }
  | { type: 'question'; event: QuestionBroadcastEvent; now: number }
  | { type: 'scores'; event: ScoreboardBroadcastEvent }
  | { type: 'select'; optionId: string }
  | { type: 'uncertain'; message: string }
  | { type: 'error'; message: string }
  | { type: 'left'; playerId: string }
  | { type: 'finished' | 'terminated' }
  | { type: 'announce'; message: string };

export function formatQuestion(event: QuestionBroadcastEvent): Question {
  if (!Number.isInteger(event.questionIndex) || event.questionIndex < 0 ||
    !Number.isInteger(event.totalQuestions) || event.totalQuestions <= event.questionIndex ||
    !event.question?.id || typeof event.question.content !== 'string' ||
    !Array.isArray(event.question.answers) || !event.question.answers.length ||
    event.question.answers.some((answer) => !answer.id || typeof answer.content !== 'string')) {
    throw new Error('The server returned an invalid question.');
  }
  return {
    id: event.question.id, number: event.questionIndex + 1,
    totalQuestions: event.totalQuestions, category: event.question.category || 'General Knowledge',
    text: event.question.content, timeLimitSeconds: event.timeLimitSeconds ?? 15,
    correctOptionId: '', options: event.question.answers.map((answer) => ({ id: answer.id, text: answer.content })),
  };
}

export function questionTiming(event: QuestionBroadcastEvent, now: number, requestedAt = now): GameTiming {
  if (!Number.isFinite(event.timeRemainingSeconds) || (event.timeLimitSeconds != null && !Number.isFinite(event.timeLimitSeconds))) {
    throw new Error('The server returned invalid question timing.');
  }
  const limit = Math.max(1, event.timeLimitSeconds ?? Math.max(event.timeRemainingSeconds, 15));
  const remaining = Math.max(0, Math.min(limit, event.timeRemainingSeconds));
  // Anchor the server's remaining-duration snapshot to the local clock. Comparing
  // client Date.now() to a server epoch assumes the two devices' clocks agree.
  return { deadlineMs: now + remaining * 1000 - Math.max(0, now - requestedAt), timeLimitSeconds: limit };
}

export function remainingSeconds(timing: GameTiming | null, now: number): number {
  if (!timing) return 0;
  return Math.max(0, Math.min(timing.timeLimitSeconds, Math.ceil((timing.deadlineMs - now) / 1000)));
}

export function mergePlayers(scores: ScoreboardBroadcastEvent['playerScores'], previous: Player[]): Player[] {
  const incoming = new Map(scores.map((score) => [score.userId.toLowerCase(), score]));
  const result = previous.map((player) => {
    const score = incoming.get(player.id.toLowerCase());
    incoming.delete(player.id.toLowerCase());
    return score ? { ...player, nickname: score.nickname, avatarUrl: score.avatarUrl || '', score: score.score } : player;
  });
  incoming.forEach((score) => result.push({
    id: score.userId, nickname: score.nickname, avatarUrl: score.avatarUrl || '',
    score: score.score, isReady: true, isHost: false,
  }));
  return result;
}

export function gameReducer(state: GameSessionState, action: GameAction): GameSessionState {
  if (action.type === 'reset') return { ...initialGameState, connected: action.connected };
  if (action.type === 'connection') return { ...state, connected: action.connected, syncing: true, showSyncStatus: true };
  if (state.phase === 'finished' || state.phase === 'terminated') return state;
  switch (action.type) {
    case 'syncing': return { ...state, syncing: true, showSyncStatus: !action.silent };
    case 'snapshot': {
      const { game, live, requestedAt } = action.snapshot;
      if (game.status === 'FINISHED') return {
        ...state, phase: 'finished', syncing: false, showSyncStatus: false, error: null,
        players: mergePlayers(game.playerScores, state.players),
      };
      if (state.question && game.currentQuestionIndex + 1 < state.question.number) return { ...state, syncing: false, showSyncStatus: false };
      const event: QuestionBroadcastEvent = live ?? {
        questionIndex: game.currentQuestionIndex, totalQuestions: game.totalQuestions,
        question: game.currentQuestion!, timeRemainingSeconds: game.timeRemainingSeconds ?? 0,
      };
      const question = formatQuestion(event);
      const sameQuestion = state.question?.id === question.id;
      const revealed = Boolean(game.currentQuestionRevealed || (sameQuestion && state.phase === 'revealed'));
      const accepted = game.hasUserAnsweredCurrentQuestion || (sameQuestion && state.submission === 'accepted');
      return {
        ...state, phase: revealed ? 'revealed' : 'playing', question: {
          ...question, correctOptionId: revealed ? (game.correctAnswerId ?? (sameQuestion ? state.question?.correctOptionId : '') ?? '') : '',
        }, players: mergePlayers(game.playerScores, state.players),
        timing: questionTiming(event, action.now, requestedAt),
        selectedOptionId: accepted ? (game.userSelectedAnswerId ?? (sameQuestion ? state.selectedOptionId : null)) : action.preservePending && sameQuestion ? state.selectedOptionId : null,
        submission: accepted ? 'accepted' : action.preservePending && sameQuestion ? state.submission : 'idle', syncing: false, showSyncStatus: false,
        error: sameQuestion && !accepted && state.submission === 'uncertain' ? state.error : null,
        announcement: sameQuestion ? state.announcement : `Question ${question.number} of ${question.totalQuestions}: ${question.text}.`,
      };
    }
    case 'question': {
      const question = formatQuestion(action.event);
      if (state.question && question.number <= state.question.number) return state;
      return {
        ...state, phase: 'playing', question, timing: questionTiming(action.event, action.now),
        selectedOptionId: null, submission: 'idle', error: null,
        announcement: `Question ${question.number} of ${question.totalQuestions}: ${question.text}. Category: ${question.category}.`,
      };
    }
    case 'scores': {
      if (!state.question || action.event.questionIndex + 1 !== state.question.number) return state;
      const correct = state.question.options.find((option) => option.id === action.event.correctAnswerId);
      return {
        ...state, phase: 'revealed', question: { ...state.question, correctOptionId: action.event.correctAnswerId ?? '' },
        players: mergePlayers(action.event.playerScores, state.players),
        announcement: `Round finished. The correct answer was: ${correct?.text || 'revealed'}.`,
      };
    }
    case 'select': return { ...state, selectedOptionId: action.optionId, submission: 'submitting', error: null, announcement: 'Submitting your answer.' };
    case 'uncertain': return { ...state, submission: 'uncertain', error: action.message, announcement: action.message };
    case 'error': return { ...state, phase: state.question ? state.phase : 'error', syncing: false, showSyncStatus: false, error: action.message };
    case 'left': return { ...state, players: state.players.map((player) => player.id.toLowerCase() === action.playerId.toLowerCase() ? { ...player, hasLeft: true } : player) };
    case 'finished': return { ...state, phase: 'finished', syncing: false, showSyncStatus: false };
    case 'terminated': return { ...state, phase: 'terminated', syncing: false, showSyncStatus: false };
    case 'announce': return { ...state, announcement: action.message };
  }
}
