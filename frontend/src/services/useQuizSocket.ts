import { useEffect, useState } from 'react';
import { stompService, RoomSubscriptions, QuestionBroadcastEvent, ScoreboardBroadcastEvent, RoomStateEvent } from './stomp.service';

/**
 * Custom React hook for connecting and subscribing to real-time STOMP quiz game topics.
 */
export function useQuizSocket(accessToken: string | null, roomCode: string | null) {
  const [isConnected, setIsConnected] = useState(false);
  const [gameState, setGameState] = useState<RoomStateEvent | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionBroadcastEvent | null>(null);
  const [scoreboard, setScoreboard] = useState<ScoreboardBroadcastEvent | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    stompService.connect(
      accessToken,
      () => setIsConnected(true),
      (err) => {
        setIsConnected(false);
        setLastError('STOMP Connection error');
      }
    );
  }, [accessToken]);

  useEffect(() => {
    if (!isConnected || !roomCode) return;

    const subscriptions: RoomSubscriptions = {
      onStateUpdate: (data) => setGameState(data),
      onQuestion: (data) => setCurrentQuestion(data),
      onScores: (data) => setScoreboard(data),
      onError: (err) => setLastError(err),
    };

    const unsubscribe = stompService.subscribeToRoom(roomCode, subscriptions);

    return () => {
      unsubscribe();
    };
  }, [isConnected, roomCode]);

  return {
    isConnected,
    gameState,
    currentQuestion,
    scoreboard,
    lastError,
    sendReady: () => roomCode && stompService.sendReady(roomCode),
    startGame: () => roomCode && stompService.startGame(roomCode),
    submitAnswer: (answerId: string | null) => roomCode && stompService.submitAnswer(roomCode, answerId),
  };
}

