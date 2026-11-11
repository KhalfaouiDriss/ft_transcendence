import { useCallback, useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate, type NavigateOptions } from 'react-router-dom';
import { RoomService } from '@/services/room.service';
import { getApiErrorMessage, getApiErrorStatus } from '@/services/api';

export function useGameNavigationGuard(roomCode: string, enabled: boolean, onLeft: () => void) {
  const navigate = useNavigate();
  const allowed = useRef(false);
  const mounted = useRef(false);
  const leaving = useRef(false);
  const generation = useRef(0);
  const [requested, setRequested] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const blocker = useBlocker(useCallback(() => enabled && !allowed.current, [enabled]));

  useEffect(() => {
    mounted.current = true;
    generation.current++;
    allowed.current = false;
    leaving.current = false;
    setIsLeaving(false);
    setRequested(false);
    setLeaveError(null);
    return () => { mounted.current = false; generation.current++; };
  }, [roomCode]);
  useEffect(() => {
    if (!enabled) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (allowed.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [enabled]);

  const navigateAway = useCallback((path: string, options?: NavigateOptions) => {
    allowed.current = true;
    navigate(path, options);
  }, [navigate]);

  const cancelLeave = () => {
    if (leaving.current) return;
    setRequested(false);
    setLeaveError(null);
    if (blocker.state === 'blocked') blocker.reset();
  };
  const confirmLeave = async () => {
    if (leaving.current || !roomCode || allowed.current) return;
    leaving.current = true;
    const operation = generation.current;
    setIsLeaving(true);
    setLeaveError(null);
    try {
      try { await RoomService.leaveRoom(roomCode); }
      catch (error: unknown) {
        // A deleted room no longer has a membership to forfeit.
        if (getApiErrorStatus(error) !== 404) throw error;
      }
      if (!mounted.current || operation !== generation.current || allowed.current) return;
      allowed.current = true;
      onLeft();
      setRequested(false);
      // Honour Back/link destinations; an explicit Leave button returns home.
      if (blocker.state === 'blocked') blocker.proceed();
      else navigate('/home', { replace: true });
    } catch (error: unknown) {
      if (mounted.current && operation === generation.current && !allowed.current) setLeaveError(getApiErrorMessage(error, 'Could not leave the game. Please retry.'));
    } finally {
      if (mounted.current && operation === generation.current) {
        leaving.current = false;
        setIsLeaving(false);
      }
    }
  };

  return {
    isOpen: enabled && (requested || blocker.state === 'blocked'), isLeaving, leaveError,
    requestLeave: () => { setLeaveError(null); setRequested(true); },
    cancelLeave, confirmLeave, navigateAway,
  };
}
