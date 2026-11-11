import { useEffect, useState } from 'react';
import { remainingSeconds, type GameTiming } from './gameState';

export function useQuestionTimer(timing: GameTiming | null, revealed: boolean): number {
  const [, setSeconds] = useState(() => remainingSeconds(timing, Date.now()));
  useEffect(() => {
    const update = () => setSeconds(remainingSeconds(timing, Date.now()));
    update();
    if (!timing || revealed) return;
    // One interval per question. Recompute from the deadline rather than counting
    // ticks, so background-tab throttling does not accumulate countdown drift.
    const timer = window.setInterval(update, 250);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [timing, revealed]);
  return revealed ? 0 : remainingSeconds(timing, Date.now());
}
