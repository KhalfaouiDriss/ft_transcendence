import React, { useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { useRoom } from '@/app/providers/RoomProvider';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useToast } from '@/components/ui/Toast';
import { GameLeaderboard } from '@/components/game/GameLeaderboard';
import { GameQuestionPanel } from '@/components/game/GameQuestionPanel';
import { LeaveGameModal } from '@/components/game/LeaveGameModal';
import { useGameSession } from '@/hooks/game/useGameSession';
import { useGameNavigationGuard } from '@/hooks/game/useGameNavigationGuard';
import { useQuestionTimer } from '@/hooks/game/useQuestionTimer';
import { normalizeRoomCode } from '@/services/room.service';

const ANSWER_SUBMITTED_MESSAGE = 'Answer submitted. Waiting for the round to finish.';

export const GamePage: React.FC = () => {
  // Keep the public route unchanged; its gameId parameter is a room code.
  const { gameId } = useParams<{ gameId: string }>();
  const roomCode = normalizeRoomCode(gameId ?? '');
  const { user } = useAuth();
  const { setRoom, setPlayers } = useRoom();
  const { showToast } = useToast();
  const { state, selectOption, retry } = useGameSession(roomCode);
  const terminal = state.phase === 'finished' || state.phase === 'terminated';
  const navigation = useGameNavigationGuard(roomCode, !terminal, () => {
    setRoom(null);
    setPlayers([]);
    showToast('You left the game. This match will not count for you.', 'info');
  });
  const isRevealed = state.phase === 'revealed' || terminal;
  const timerSeconds = useQuestionTimer(state.timing, isRevealed);
  const answersDisabled = state.phase !== 'playing' || !state.connected || state.syncing ||
    state.submission !== 'idle' || timerSeconds <= 0 || navigation.isOpen || navigation.isLeaving;
  const completedRoom = useRef<string | null>(null);
  const roundNotifications = useRef({ roomCode, questionId: '', accepted: false, expired: false });

  useEffect(() => {
    if (roundNotifications.current.roomCode !== roomCode) {
      roundNotifications.current = { roomCode, questionId: '', accepted: false, expired: false };
      return; // The session may still contain the previous room until its reset renders.
    }
    if (!state.question || state.phase !== 'playing') return;
    if (roundNotifications.current.questionId !== state.question.id) {
      roundNotifications.current = { roomCode, questionId: state.question.id, accepted: false, expired: false };
    }
    const notified = roundNotifications.current;
    if (state.submission === 'accepted' && !notified.accepted) {
      notified.accepted = true;
      showToast(ANSWER_SUBMITTED_MESSAGE, 'success');
    } else if (timerSeconds <= 0 && state.submission === 'idle' && state.connected &&
      !state.syncing && !state.error && !notified.expired) {
      notified.expired = true;
      showToast('Time is up. Waiting for the server…', 'info');
    }
  }, [roomCode, state.question?.id, state.phase, state.submission, state.connected, state.syncing, state.error, timerSeconds, showToast]);

  useEffect(() => {
    if (!terminal || completedRoom.current === roomCode) return;
    completedRoom.current = roomCode;
    setRoom(null);
    setPlayers([]);
    if (state.phase === 'finished') {
      showToast('Game finished! Loading match summary...', 'success');
      navigation.navigateAway(`/game/${roomCode}/results`, { state: { players: state.players }, replace: true });
    } else {
      showToast('The game is no longer available.', 'warning');
      navigation.navigateAway('/home', { replace: true });
    }
  }, [terminal, roomCode, state.phase, state.players, navigation.navigateAway, setRoom, setPlayers, showToast]);

  useEffect(() => {
    if (answersDisabled || !state.question) return;
    const question = state.question;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target;
      // Character-only shortcuts are active only inside the answer component.
      if (!(target instanceof HTMLElement) || !target.closest('[data-game-answers]')) return;
      const key = event.key.toUpperCase();
      const index = /^[1-4]$/.test(key) ? Number(key) - 1 : ['A', 'B', 'C', 'D'].indexOf(key);
      const option = question.options[index];
      if (option) { event.preventDefault(); selectOption(option.id); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [answersDisabled, state.question, selectOption]);

  // Submission feedback is already announced by its inline status, alert, or toast.
  const submissionAnnouncement = state.announcement === 'Submitting your answer.' ||
    state.announcement === ANSWER_SUBMITTED_MESSAGE || Boolean(state.error && state.announcement === state.error);
  const announcement = timerSeconds === 5 && !isRevealed
    ? 'Warning: 5 seconds remaining in this round!' : submissionAnnouncement ? '' : state.announcement;
  const inlineStatus = state.submission === 'submitting' ? 'Submitting your answer…'
    : state.submission === 'uncertain' ? 'Your answer has not been confirmed. Synchronize before trying again.'
      : state.syncing && state.showSyncStatus ? 'Synchronizing game state…' : '';
  const statusLoading = state.submission === 'submitting' || (state.syncing && state.showSyncStatus);

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden flex flex-col">
      <BackgroundDecoration />
      <main id="main-content" tabIndex={-1} className="w-full max-w-[1650px] mx-auto p-[30px_50px_50px] flex-1 flex flex-col justify-center max-[800px]:p-[20px_18px_50px] outline-none">
        <h1 className="sr-only">Live quiz game</h1>
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">{announcement}</div>
        <div className="flex items-center justify-between gap-[16px] mb-[28px]">
          <Button variant="secondary" size="sm" onClick={navigation.requestLeave} disabled={terminal}>Leave Game</Button>
          {state.question && (
            <div className="p-[10px_22px] rounded-[20px] bg-yellow/10 border border-yellow/35 text-yellow text-[0.95rem] font-[800] tracking-[0.02em] shadow-[0_0_25px_rgba(250,204,21,0.18)]">
              Question {state.question.number} of {state.question.totalQuestions}
            </div>
          )}
        </div>

        {!state.connected && !terminal && <p role="status" className="text-yellow mb-[16px]">Connecting to the game server… Answers are paused until the connection is restored.</p>}
        {state.error && (
          <div role="alert" className="text-white mb-[20px] flex flex-wrap items-center gap-[12px]">
            <p>{state.error}</p>
            <Button variant="secondary" size="sm" onClick={retry} isLoading={state.syncing}>Retry synchronization</Button>
          </div>
        )}
        {!state.question ? (
          <div className="flex-1 flex flex-col justify-center items-center gap-[20px] text-center text-white">
            {state.phase === 'error' ? <>
              <h2 className="text-[1.5rem]">Unable to open this game</h2>
              <Button variant="primary" size="lg" onClick={navigation.requestLeave}>Return Home</Button>
            </> : <>
              <LoadingSpinner size="lg" label="Waiting for the game to start..." />
              <p className="opacity-70 mt-[8px]">Restoring the current question and your answer status</p>
            </>}
          </div>
        ) : <>
          <div role="status" className="text-muted" aria-live="polite" aria-atomic="true">
            {inlineStatus && (
              <span className={`inline-flex items-center gap-[10px] mb-[16px] ${state.submission === 'uncertain' ? 'text-yellow' : ''}`}>
                {statusLoading && state.submission !== 'uncertain' && <LoadingSpinner size="xs" variant="inline" label="" decorative />}
                {inlineStatus}
              </span>
            )}
          </div>
          <div className="flex gap-[32px] items-stretch w-full max-[1024px]:flex-col-reverse">
            <GameLeaderboard players={state.players} currentUserId={user?.id} />
            <GameQuestionPanel question={state.question} timerSeconds={timerSeconds}
              timeLimitSeconds={state.timing?.timeLimitSeconds ?? state.question.timeLimitSeconds}
              selectedOptionId={state.selectedOptionId} isRevealed={isRevealed}
              disabled={answersDisabled} onSelect={selectOption} />
          </div>
        </>}
      </main>
      <LeaveGameModal isOpen={navigation.isOpen} isLeaving={navigation.isLeaving} error={navigation.leaveError}
        onCancel={navigation.cancelLeave} onConfirm={navigation.confirmLeave} />
    </div>
  );
};
