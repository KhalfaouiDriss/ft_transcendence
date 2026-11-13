import { useCallback, useEffect, useReducer, useRef } from 'react';
import { GameService } from '@/services/game.service';
import { getApiErrorMessage } from '@/services/api';
import { stompService } from '@/services/stomp.service';
import { gameReducer, initialGameState, remainingSeconds, type GameAction } from './gameState';

const ANSWER_ACK_TIMEOUT_MS = 8000;
const FOCUS_REFRESH_DEDUP_MS = 250;

export function useGameSession(roomCode: string) {
  const [state, dispatch] = useReducer(gameReducer, initialGameState);
  const current = useRef(state);
  const controls = useRef({ select: (_id: string) => {}, retry: () => {} });

  useEffect(() => {
    let disposed = false;
    let revision = 0;
    let requestId = 0;
    let requestInFlight = false;
    let lastFocusRefreshAt = -Infinity;
    let requestController: AbortController | undefined;
    let recoveryTimer: ReturnType<typeof setTimeout> | undefined;
    let answerTimer: ReturnType<typeof setTimeout> | undefined;
    let pending: { questionId: string; reconcile: boolean } | null = null;

    const commit = (action: GameAction) => {
      if (disposed) return;
      current.current = gameReducer(current.current, action);
      dispatch(action);
    };
    const terminal = () => ['finished', 'terminated'].includes(current.current.phase);
    const clearPending = () => {
      clearTimeout(answerTimer);
      pending = null;
    };
    const scheduleSync = (delay: number) => {
      clearTimeout(recoveryTimer);
      if (!disposed && !terminal()) recoveryTimer = setTimeout(() => { void synchronize(true); }, delay);
    };
    const scheduleRecovery = () => {
      const { timing, phase } = current.current;
      if (terminal()) return;
      // Recover missed reveal/question/finish broadcasts without continuously
      // polling during the normal answering phase.
      scheduleSync(phase === 'revealed' ? 2500 : timing ? Math.max(1500, timing.deadlineMs - Date.now() + 1500) : 5000);
    };
    const synchronize = async (background = false) => {
      if (disposed || terminal()) return;
      // Focus/visibility checks can share an existing request. Foreground work
      // (manual retry, reconnect, or answer reconciliation) may supersede it.
      if (background && requestInFlight) return;
      const session = current.current;
      const silent = background && Boolean(session.question) && session.connected && !session.error &&
        (!session.syncing || !session.showSyncStatus);
      const id = ++requestId;
      const startingRevision = revision;
      requestController?.abort();
      requestController = new AbortController();
      requestInFlight = true;
      commit({ type: 'syncing', silent });
      try {
        const snapshot = await GameService.getSnapshot(roomCode, requestController.signal);
        if (disposed || id !== requestId || terminal()) return;
        if (startingRevision !== revision) {
          scheduleSync(0);
          return;
        }
        const samePendingQuestion = pending?.questionId === snapshot.game.currentQuestion?.id;
        const preservePending = Boolean(samePendingQuestion && !pending?.reconcile && !snapshot.game.hasUserAnsweredCurrentQuestion);
        const wasSubmitting = Boolean(pending);
        commit({ type: 'snapshot', snapshot, now: Date.now(), preservePending });
        if (!preservePending) {
          clearPending();
          if (wasSubmitting && snapshot.game.hasUserAnsweredCurrentQuestion) {
            commit({ type: 'announce', message: 'Answer submitted. Waiting for the round to finish.' });
          }
        }
        scheduleRecovery();
      } catch (error: unknown) {
        if (disposed || id !== requestId || terminal()) return;
        if (startingRevision !== revision) { scheduleSync(0); return; }
        commit({ type: 'error', message: getApiErrorMessage(error, 'Could not restore the game. Please retry.') });
        scheduleSync(5000);
      } finally {
        if (id === requestId) requestInFlight = false;
      }
    };

    commit({ type: 'reset', connected: stompService.connected });
    if (!roomCode) {
      commit({ type: 'error', message: 'The room code is missing.' });
      return;
    }
    // Own this subscription independently of RoomProvider. Its cleanup must not
    // cancel the game's finish/receipt listeners when global room state clears.
    const unsubscribe = stompService.subscribeToRoom(roomCode, {
      onQuestion: (event) => {
        if (disposed || terminal()) return;
        revision++;
        const previousId = current.current.question?.id;
        try {
          commit({ type: 'question', event, now: Date.now() });
          if (previousId !== current.current.question?.id) clearPending();
          scheduleRecovery();
        } catch (error: unknown) {
          commit({ type: 'error', message: getApiErrorMessage(error, 'Invalid question received.') });
          scheduleSync(0);
        }
      },
      onScores: (event) => {
        if (disposed || terminal()) return;
        revision++;
        commit({ type: 'scores', event });
        // Scores for a missed question cannot be applied to the displayed one.
        if (event.questionIndex + 1 !== current.current.question?.number) scheduleSync(0);
        else scheduleRecovery();
      },
      onAnswerReceipt: () => {
        if (!pending || disposed || terminal()) return;
        // The receipt has no question ID. Reconcile against the authoritative
        // snapshot rather than applying a potentially delayed receipt to a new round.
        pending.reconcile = true;
        revision++;
        void synchronize();
      },
      onError: (message) => {
        if (disposed || terminal()) return;
        revision++;
        if (pending) {
          pending.reconcile = true;
          commit({ type: 'uncertain', message: message.replace(/^Error:\s*/, '') });
        } else commit({ type: 'error', message: message.replace(/^Error:\s*/, '') });
        void synchronize();
      },
      onStateUpdate: (event) => {
        if (disposed || terminal() || event.roomCode.toUpperCase() !== roomCode) return;
        revision++;
        if (event.type === 'GAME_FINISHED') {
          clearPending();
          clearTimeout(recoveryTimer);
          commit({ type: 'finished' });
        } else if (event.type === 'ROOM_DISBANDED') {
          clearPending();
          clearTimeout(recoveryTimer);
          commit({ type: 'terminated' });
        } else if (event.type === 'PLAYER_LEFT') {
          const payload = event.payload as { userId?: string; id?: string; playerId?: string } | null;
          const playerId = payload?.userId || payload?.id || payload?.playerId;
          if (playerId) commit({ type: 'left', playerId });
          scheduleSync(0);
        }
      },
    });
    const unsubscribeConnection = stompService.onConnectionChange((connected) => {
      if (disposed || terminal()) return;
      revision++;
      commit({ type: 'connection', connected });
      if (pending) {
        pending.reconcile = true;
        if (!connected) commit({ type: 'uncertain', message: 'Connection lost. Your answer will be checked after reconnecting.' });
      }
      if (connected) void synchronize();
    });
    const onFocus = () => {
      if (document.visibilityState !== 'visible' || disposed || terminal() || requestInFlight) return;
      const now = Date.now();
      if (now - lastFocusRefreshAt < FOCUS_REFRESH_DEDUP_MS) return;
      lastFocusRefreshAt = now;
      void synchronize(true);
    };
    const onVisibility = () => { if (document.visibilityState === 'visible') onFocus(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    controls.current = {
      retry: () => { if (pending) pending.reconcile = true; void synchronize(); },
      select: (optionId) => {
        const session = current.current;
        if (session.phase !== 'playing' || session.syncing || !session.connected || session.submission !== 'idle' ||
          pending || remainingSeconds(session.timing, Date.now()) <= 0 || !session.question?.options.some((option) => option.id === optionId)) return;
        revision++;
        pending = { questionId: session.question.id, reconcile: false };
        commit({ type: 'select', optionId });
        // Set the timeout before publishing: development transports can reply synchronously.
        answerTimer = setTimeout(() => {
          if (!pending || disposed || terminal()) return;
          pending.reconcile = true;
          commit({ type: 'uncertain', message: 'Checking whether your answer was received…' });
          void synchronize();
        }, ANSWER_ACK_TIMEOUT_MS);
        if (!stompService.trySubmitAnswer(roomCode, optionId)) {
          clearPending();
          commit({ type: 'uncertain', message: 'Unable to send your answer. Restore the connection and retry.' });
          void synchronize();
        }
      },
    };
    stompService.connect();
    void synchronize();
    return () => {
      disposed = true;
      requestId++;
      requestController?.abort();
      clearTimeout(recoveryTimer);
      clearPending();
      controls.current = { select: () => {}, retry: () => {} };
      unsubscribe();
      unsubscribeConnection();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [roomCode]);

  const selectOption = useCallback((id: string) => controls.current.select(id), []);
  const retry = useCallback(() => controls.current.retry(), []);
  return { state, selectOption, retry };
}
