import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';

export function MotionControl() {
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem('aitquiz:pause-motion') === 'true'; } catch { return false; }
  });
  useEffect(() => {
    document.documentElement.toggleAttribute('data-pause-motion', paused);
    try { localStorage.setItem('aitquiz:pause-motion', String(paused)); } catch { /* Storage is optional. */ }
    return () => document.documentElement.removeAttribute('data-pause-motion');
  }, [paused]);
  return (
    <Button variant="unstyled" size="custom" aria-pressed={paused} onClick={() => setPaused(value => !value)}
      className="fixed bottom-[12px] left-[12px] z-[100] px-[12px] py-[8px] rounded-[10px] bg-dark-card border border-zinc-500 text-text text-[0.8rem]">
      Pause animations
    </Button>
  );
}
