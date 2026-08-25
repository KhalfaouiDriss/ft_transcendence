import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { QuestionOptionCard } from '@/components/game/QuestionOptionCard';
import { Player, Question } from '@/types';
import { wsService } from '@/services/websocket.service';
import { ApiClient, getApiErrorMessage } from '@/services/api';
import { useToast } from '@/components/ui/Toast';
import { useRoom } from '@/app/providers/RoomProvider';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

interface LiveGameState {
  questionIndex: number;
  totalQuestions: number;
  question: {
    id: string;
    content: string;
    answers: Array<{ id: string; content: string }>;
  };
  timeRemainingSeconds: number;
  /** The total time limit for this question (e.g. 30). Never changes once the question starts. */
  timeLimitSeconds: number;
  questionStartedAtEpochMs: number;
}

interface GameStateResponse {
  gameId: string;
  roomCode: string;
  status: string;
  currentQuestionIndex: number;
  totalQuestions: number;
  currentQuestion: any;
  timeRemainingSeconds: number | null;
  hasUserAnsweredCurrentQuestion: boolean;
  userSelectedAnswerId?: string | null;
  currentQuestionRevealed?: boolean;
  correctAnswerId?: string | null;
  playerScores: Array<{
    userId: string;
    nickname: string;
    avatarUrl: string | null;
    score: number;
  }>;
  startedAt: string;
  endedAt: string | null;
}

/**
 * Calculates the accurate remaining time based on the server's question start timestamp.
 * All clients use the same absolute reference point, so countdowns are synchronized.
 */
function calcRemainingFromServer(questionStartedAtEpochMs: number, timeLimitSecs: number): number {
  if (!questionStartedAtEpochMs || questionStartedAtEpochMs <= 0) return timeLimitSecs;
  const elapsedMs = Date.now() - questionStartedAtEpochMs;
  return Math.max(0, timeLimitSecs - Math.floor(elapsedMs / 1000));
}

export const GamePage: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const { setRoom: setGlobalRoom, setPlayers: setGlobalPlayers } = useRoom();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [liveQuestion, setLiveQuestion] = useState<Question | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [voterSelections, setVoterSelections] = useState<Record<string, Player[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [hasAnsweredCurrent, setHasAnsweredCurrent] = useState(false);

  // Track server timing for synchronized countdown
  const questionStartedAtRef = useRef<number>(0);
  const timeLimitRef = useRef<number>(30);

  const [players, setPlayers] = useState<Player[]>([]);

  // Use a ref to always have the latest players for navigation
  const playersRef = useRef<Player[]>([]);
  useEffect(() => { playersRef.current = players; }, [players]);

  /**
   * Format a question broadcast (from WebSocket or REST) into the local Question type.
   */
  const formatQuestion = useCallback((data: any): Question => {
    const qData = data.question;
    return {
      id: qData.id,
      number: (data.questionIndex || 0) + 1,
      totalQuestions: data.totalQuestions || 5,
      category: qData.category || 'General Knowledge',
      text: qData.content,
      timeLimitSeconds: data.timeRemainingSeconds || 15,
      correctOptionId: '',
      options: (qData.answers || []).map((ans: any) => ({
        id: ans.id,
        text: ans.content,
      })),
    };
  }, []);

  /**
   * On mount: Fetch the live game state from the REST API.
   * This handles page refresh — we get the current question and accurate timer.
   */
  useEffect(() => {
    if (!gameId) return;

    const fetchLiveState = async () => {
      try {
        // Fetch live orchestrator state (current question + server timestamp)
        const liveRes = await ApiClient.get<ApiResponse<LiveGameState>>(`/rooms/${gameId}/game/live`);
        const liveState = liveRes.data;

        if (liveState && liveState.question) {
          const formattedQ = formatQuestion(liveState);
          setLiveQuestion(formattedQ);
          setCurrentQuestionIndex(liveState.questionIndex);

          // Use the TOTAL time limit + server start timestamp to calculate remaining.
          // timeLimitSeconds is always the full limit (e.g. 30), never the pre-computed remaining.
          const totalLimit = liveState.timeLimitSeconds || liveState.timeRemainingSeconds;
          questionStartedAtRef.current = liveState.questionStartedAtEpochMs;
          timeLimitRef.current = totalLimit;

          if (liveState.questionStartedAtEpochMs > 0) {
            // Calculate remaining from the absolute server timestamp
            setTimerSeconds(calcRemainingFromServer(liveState.questionStartedAtEpochMs, totalLimit));
          } else {
            // Fallback: use the server-computed remaining directly
            setTimerSeconds(liveState.timeRemainingSeconds);
          }
          setIsRevealed(false);
        }

        // Fetch full game state (for player scores and hasAnswered status)
        const gameRes = await ApiClient.get<ApiResponse<GameStateResponse>>(`/rooms/${gameId}/game`);
        const gameState = gameRes.data;

        if (gameState) {
          if (gameState.status === 'FINISHED') {
            // Game already finished — go straight to results
            const finalPlayers = (gameState.playerScores || []).map((ps) => ({
              id: ps.userId,
              nickname: ps.nickname,
              avatarUrl: ps.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${ps.userId}`,
              score: ps.score || 0,
              isReady: true,
              isHost: false,
            }));
            navigate(`/game/${gameId}/results`, { state: { players: finalPlayers } });
            return;
          }

          if (gameState.playerScores && gameState.playerScores.length > 0) {
            setPlayers(
              gameState.playerScores.map((ps) => ({
                id: ps.userId,
                nickname: ps.nickname,
                avatarUrl: ps.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${ps.userId}`,
                score: ps.score || 0,
                isReady: true,
                isHost: false,
              }))
            );
          }

          if (gameState.hasUserAnsweredCurrentQuestion) {
            setHasAnsweredCurrent(true);
          }
          if (gameState.userSelectedAnswerId) {
            setSelectedOptionId(gameState.userSelectedAnswerId);
          }
          if (gameState.currentQuestionRevealed) {
            setIsRevealed(true);
            if (gameState.correctAnswerId) {
              setLiveQuestion((previousQuestion) => previousQuestion
                ? { ...previousQuestion, correctOptionId: gameState.correctAnswerId! }
                : previousQuestion);
            }
          }
        }
      } catch (err: unknown) {
        showToast(getApiErrorMessage(err, 'Could not load the live game state.'), 'error');
        // If game doesn't exist, the user might have arrived at a stale URL
      } finally {
        setIsLoading(false);
      }
    };

    fetchLiveState();
  }, [gameId, navigate, formatQuestion, showToast]);

  // Subscribe to real-time game events over WebSockets
  useEffect(() => {
    if (!gameId) return;

    let resultsFallbackTimer: ReturnType<typeof setTimeout> | undefined;
    wsService.subscribeToRoom(gameId);

    const unsubscribeQuestion = wsService.on('game:question', (data: any) => {
      const qData = data.question;
      if (qData) {
        const formattedQ = formatQuestion(data);
        setLiveQuestion(formattedQ);
        setCurrentQuestionIndex(data.questionIndex || 0);

        // Use server timestamp for synchronized countdown.
        // timeLimitSeconds is the total limit; timeRemainingSeconds is a snapshot at broadcast time.
        const serverStartMs = data.questionStartedAtEpochMs || 0;
        const totalLimit = data.timeLimitSeconds || data.timeRemainingSeconds || 15;
        questionStartedAtRef.current = serverStartMs;
        timeLimitRef.current = totalLimit;

        if (serverStartMs > 0) {
          setTimerSeconds(calcRemainingFromServer(serverStartMs, totalLimit));
        } else {
          setTimerSeconds(data.timeRemainingSeconds || totalLimit);
        }

        setSelectedOptionId(null);
        setIsRevealed(false);
        setVoterSelections({});
        setHasAnsweredCurrent(false);
        setIsLoading(false);
      }
    });

    const unsubscribeScores = wsService.on('game:scores', (data: any) => {
      setIsRevealed(true);
      if (data.correctAnswerId) {
        setLiveQuestion((prev) => prev ? { ...prev, correctOptionId: data.correctAnswerId } : null);
      }
      if (data.playerScores && data.playerScores.length > 0) {
        setPlayers(
          data.playerScores.map((ps: any) => ({
            id: ps.userId || ps.playerId || ps.id,
            nickname: ps.nickname,
            avatarUrl: ps.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${ps.userId || ps.playerId || ps.id}`,
            score: ps.score || 0,
            isReady: true,
            isHost: false,
          }))
        );
      }
      // Jackson may serialize boolean isFinal as "final" (JavaBean convention) — check both
      const isFinalScore = data.isFinal ?? data.final ?? false;
      if (isFinalScore) {
        showToast('Game finished! Loading match summary...', 'success');
        setGlobalRoom(null);
        setGlobalPlayers([]);
        // Use a delayed fallback if the committed GAME_FINISHED event is missed.
        if (resultsFallbackTimer) clearTimeout(resultsFallbackTimer);
        resultsFallbackTimer = setTimeout(() => {
          navigate(`/game/${gameId}/results`, { state: { players: playersRef.current }, replace: true });
        }, 4500);
      }
    });

    // The backend publishes this only after scores and rank snapshots are committed.
    const unsubscribeState = wsService.on('room:state', (event: any) => {
      if (event.type === 'GAME_FINISHED') {
        if (resultsFallbackTimer) clearTimeout(resultsFallbackTimer);
        showToast('Game finished! Loading match summary...', 'success');
        setGlobalRoom(null);
        setGlobalPlayers([]);
        navigate(`/game/${gameId}/results`, { state: { players: playersRef.current }, replace: true });
      }
    });

    return () => {
      if (resultsFallbackTimer) clearTimeout(resultsFallbackTimer);
      unsubscribeQuestion();
      unsubscribeScores();
      unsubscribeState();
    };
  }, [gameId, navigate, showToast, formatQuestion]);

  // Countdown timer effect — uses server timestamp for accuracy
  useEffect(() => {
    if (isRevealed || !liveQuestion) return;

    if (timerSeconds <= 0) {
      // Don't set isRevealed here — wait for the server's score broadcast
      // The server-side timeout handler will advance the game
      return;
    }

    const interval = setInterval(() => {
      // Recalculate from server timestamp each tick to stay accurate
      if (questionStartedAtRef.current > 0) {
        const remaining = calcRemainingFromServer(questionStartedAtRef.current, timeLimitRef.current);
        setTimerSeconds(remaining);
      } else {
        setTimerSeconds((prev) => Math.max(0, prev - 1));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timerSeconds, isRevealed, liveQuestion]);

  const currentUserPlayer = players.find((p) => String(p.id).toLowerCase() === String(user?.id).toLowerCase()) || players[0];

  // Handle option click
  const handleSelectOption = (optionId: string) => {
    if (selectedOptionId || isRevealed || !gameId || hasAnsweredCurrent) return;
    setSelectedOptionId(optionId);
    setHasAnsweredCurrent(true);
    wsService.send('room:answer', { roomCode: gameId, answerId: optionId });
    showToast('Answer submitted! Waiting for question countdown...', 'info');
  };

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  // Loading state — shown until we receive real data from REST or WebSocket
  if (isLoading || !liveQuestion) {
    return (
      <div className="min-h-screen w-full relative overflow-x-hidden flex flex-col">
        <BackgroundDecoration />
        <div className="flex-1 flex flex-col justify-center items-center p-[30px_50px_50px] max-[800px]:p-[20px_18px_50px]">
          <div className="text-center text-white">
            <h2 className="text-[1.5rem]">⏳ Waiting for the game to start...</h2>
            <p className="opacity-70 mt-[8px]">Connecting to the game server</p>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = liveQuestion;

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden flex flex-col">
      <BackgroundDecoration />

      <div className="w-full max-w-[1650px] mx-auto p-[30px_50px_50px] flex-1 flex flex-col justify-center max-[800px]:p-[20px_18px_50px]">
        {/* TOP BAR: ONLY QUESTION COUNTER */}
        <div className="flex items-center justify-end mb-[28px]">
          <div className="p-[10px_22px] rounded-[20px] bg-yellow/12 border border-yellow/35 text-yellow text-[0.95rem] font-[800] tracking-[0.02em] shadow-[0_0_25px_rgba(250,204,21,0.18)]">
            Question {currentQuestion.number} of {currentQuestion.totalQuestions}
          </div>
        </div>

        {/* MAIN GAME CONTENT GRID (SIDEBAR RANKING + QUESTION CARD) */}
        <div className="flex gap-[32px] items-stretch w-full max-[1024px]:flex-col-reverse">
          {/* SIDEBAR SCOREBOARD CONTAINER */}
          <aside className="w-[290px] shrink-0 bg-white/5 border border-border rounded-[26px] p-[26px_20px] backdrop-blur-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.4)] flex flex-col max-[1024px]:w-full max-[1024px]:max-h-[400px]">
            <div className="pb-[14px] mb-[18px] border-b border-white/10">
              <span className="text-[0.88rem] font-[800] uppercase tracking-[0.08em] text-yellow">Live Ranking ({sortedPlayers.length})</span>
            </div>
            {/* Scrollable list */}
            <div className="flex flex-col gap-[12px] max-h-[520px] overflow-y-auto pl-[8px] pr-[4px] py-[8px] custom-scrollbar">
              {sortedPlayers.map((player, idx) => (
                <div
                  key={player.id}
                  className={`w-full relative p-[14px_16px] flex items-center gap-[14px] rounded-[16px] border bg-white/5 transition-all duration-250 overflow-visible ${
                    player.id === user?.id 
                      ? 'border-yellow/55 bg-[linear-gradient(135deg,rgba(250,204,21,0.12),rgba(255,255,255,0.04))]' 
                      : 'border-border'
                  }`}
                >
                  <span className="absolute -top-[8px] -left-[8px] w-[26px] h-[26px] rounded-full bg-yellow text-[#111] text-[0.76rem] font-[900] flex items-center justify-center z-[5] shadow-[0_0_12px_rgba(250,204,21,0.35)]">
                    #{idx + 1}
                  </span>
                  <Avatar src={player.avatarUrl} name={player.nickname} size="md" />
                  <div className="min-w-0">
                    <div className="max-w-[150px] overflow-hidden whitespace-nowrap text-ellipsis text-[0.9rem] font-[800] text-white">
                      {player.nickname}
                    </div>
                    <div className="mt-[3px] text-[0.82rem] text-yellow font-[700]">
                      {player.score.toLocaleString()} PTS
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* MAIN QUESTION CONTAINER */}
          <Card variant="default" hoverable={false} className="flex-1 min-w-0 p-[45px_50px] rounded-[28px] flex flex-col justify-between min-h-[550px] max-[1024px]:p-[30px_25px] max-[1024px]:min-h-auto max-[800px]:p-[20px_15px]">
          <div className="flex items-center justify-between mb-[20px]">
            <Badge variant="yellow">{currentQuestion.category}</Badge>

            <div className={`w-[52px] h-[52px] rounded-full border-[3px] flex items-center justify-center font-[900] text-[1.05rem] ${
              timerSeconds <= 3 ? 'border-red-500 text-red-500 animate-[pulse_0.5s_infinite_alternate]' : 'border-yellow text-yellow'
            }`}>
              <span>{timerSeconds}s</span>
            </div>
          </div>

          <ProgressBar
            progress={timeLimitRef.current > 0 ? (timerSeconds / timeLimitRef.current) * 100 : 0}
            color={timerSeconds <= 3 ? 'red' : 'yellow'}
            height={4}
            className="mb-[30px]"
          />

          <h2 className="text-[clamp(1.6rem,3.5vw,2.5rem)] leading-[1.35] tracking-[-0.04em] text-white mb-[35px]">
            {currentQuestion.text}
          </h2>

          {/* ANSWER OPTIONS GRID */}
          <div className="grid grid-cols-2 gap-[16px] max-[800px]:grid-cols-1">
            {currentQuestion.options.map((option, idx) => (
              <QuestionOptionCard
                key={option.id}
                option={option}
                index={idx}
                isSelected={selectedOptionId === option.id}
                isRevealed={isRevealed}
                isCorrect={option.id === currentQuestion.correctOptionId}
                voters={voterSelections[option.id] || []}
                onSelect={handleSelectOption}
                disabled={isRevealed || hasAnsweredCurrent}
              />
            ))}
          </div>
        </Card>
      </div>      </div>
    </div>
  );
};