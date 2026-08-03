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
import { ApiClient } from '@/services/api';
import { useToast } from '@/components/ui/Toast';
import './GamePage.css';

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
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [liveQuestion, setLiveQuestion] = useState<Question | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isHintModalOpen, setIsHintModalOpen] = useState(false);
  const [usedHints, setUsedHints] = useState<Record<string, boolean>>({});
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
      hint: qData.hint || 'Focus on key terms in the question.',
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
              avatarUrl: ps.avatarUrl || '',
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
                avatarUrl: ps.avatarUrl || '',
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
        }
      } catch (err) {
        console.error('Error fetching live game state:', err);
        // If game doesn't exist, the user might have arrived at a stale URL
      } finally {
        setIsLoading(false);
      }
    };

    fetchLiveState();
  }, [gameId, navigate, formatQuestion]);

  // Subscribe to real-time game events over WebSockets
  useEffect(() => {
    if (!gameId) return;

    const token = localStorage.getItem('access_token') || localStorage.getItem('token') || 'cookie_auth';
    wsService.subscribeToRoom(gameId, token);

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
            avatarUrl: ps.avatarUrl || '',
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
        setTimeout(() => navigate(`/game/${gameId}/results`, { state: { players: playersRef.current } }), 3000);
      }
    });

    // Fallback: listen for GAME_FINISHED state event in case scores isFinal is missed
    const unsubscribeState = wsService.on('room:state', (event: any) => {
      if (event.type === 'GAME_FINISHED') {
        showToast('Game finished! Loading match summary...', 'success');
        setTimeout(() => navigate(`/game/${gameId}/results`, { state: { players: playersRef.current } }), 3000);
      }
    });

    return () => {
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

  // Open hint modal with warning
  const handleRequestHint = () => {
    if (!liveQuestion || usedHints[liveQuestion.id]) return;
    if (currentUserPlayer && currentUserPlayer.score < 10) {
      showToast('You need at least 10 points to request a hint!', 'warning');
      return;
    }
    setIsHintModalOpen(true);
  };

  // Confirm hint & deduct 10 points
  const handleConfirmHint = () => {
    if (!liveQuestion) return;
    setIsHintModalOpen(false);
    setUsedHints((prev) => ({ ...prev, [liveQuestion.id]: true }));

    // Deduct 10 points from user score (local optimistic update)
    if (currentUserPlayer) {
      setPlayers((prev) =>
        prev.map((p) => (String(p.id).toLowerCase() === String(currentUserPlayer.id).toLowerCase() ? { ...p, score: Math.max(0, p.score - 10) } : p))
      );
    }

    showToast('AI Hint revealed! -10 PTS deducted.', 'warning');
  };

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  // Loading state — shown until we receive real data from REST or WebSocket
  if (isLoading || !liveQuestion) {
    return (
      <div className="game-wrapper">
        <BackgroundDecoration />
        <div className="game-app" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
          <div style={{ textAlign: 'center', color: 'white' }}>
            <h2>⏳ Waiting for the game to start...</h2>
            <p style={{ opacity: 0.7, marginTop: '8px' }}>Connecting to the game server</p>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = liveQuestion;

  return (
    <div className="game-wrapper">
      <BackgroundDecoration />

      <div className="game-app">
        {/* TOP BAR: ONLY QUESTION COUNTER */}
        <div className="game-topbar">
          <div className="question-counter-badge">
            Question {currentQuestion.number} of {currentQuestion.totalQuestions}
          </div>
        </div>

        {/* MAIN GAME CONTENT GRID (SIDEBAR RANKING + QUESTION CARD) */}
        <div className="game-main-content">
          {/* SIDEBAR SCOREBOARD CONTAINER */}
          <aside className="sidebar-scoreboard-container">
            <div className="sidebar-scoreboard-header">
              <span className="sidebar-title">Live Ranking ({sortedPlayers.length})</span>
            </div>
            <div className="sidebar-player-list">
              {sortedPlayers.map((player, idx) => (
                <div
                  key={player.id}
                  className={`player-score-card ${player.id === user?.id ? 'current-player' : ''}`}
                >
                  <span className="rank-badge">#{idx + 1}</span>
                  <Avatar src={player.avatarUrl} name={player.nickname} size="md" />
                  <div className="player-score-info">
                    <div className="player-name">{player.nickname}</div>
                    <div className="player-points">{player.score.toLocaleString()} PTS</div>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* MAIN QUESTION CONTAINER */}
          <Card variant="default" hoverable={false} className="question-card">
          <div className="question-header">
            <div className="category-hint-row">
              <Badge variant="yellow">{currentQuestion.category}</Badge>
              <Button
                variant={usedHints[currentQuestion.id] ? 'secondary' : 'outline'}
                size="sm"
                onClick={handleRequestHint}
                disabled={usedHints[currentQuestion.id] || isRevealed}
                className="hint-trigger-btn"
              >
                {usedHints[currentQuestion.id] ? '✓ Hint Unlocked' : '💡 Get Hint (-10 PTS)'}
              </Button>
            </div>

            <div className={`timer-ring ${timerSeconds <= 3 ? 'timer-warning' : ''}`}>
              <span>{timerSeconds}s</span>
            </div>
          </div>

          <ProgressBar
            progress={timeLimitRef.current > 0 ? (timerSeconds / timeLimitRef.current) * 100 : 0}
            color={timerSeconds <= 3 ? 'red' : 'yellow'}
            height={4}
            className="question-progress"
          />

          <h2 className="question-text">{currentQuestion.text}</h2>

          {/* REVEALED HINT BANNER */}
          {usedHints[currentQuestion.id] && (
            <div className="hint-banner">
              <span className="hint-icon">💡</span>
              <div className="hint-content">
                <strong>AI HINT (-10 PTS DEDUCTED):</strong>
                <p>{currentQuestion.hint}</p>
              </div>
            </div>
          )}

          {/* ANSWER OPTIONS GRID */}
          <div className="options-grid">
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
      </div>
      </div>

      {/* HINT WARNING CONFIRMATION MODAL */}
      <Modal
        isOpen={isHintModalOpen}
        onClose={() => setIsHintModalOpen(false)}
        title="💡 Request AI Question Hint"
        subtitle="Point deduction warning"
      >
        <div className="hint-warning-body">
          <p className="hint-warning-text">
            Using an AI hint will cost <strong>10 Points (-10 PTS)</strong> from your current match score.
          </p>

          <div className="hint-cost-badge">
            <div className="cost-row">
              <span>CURRENT SCORE:</span>
              <strong>{currentUserPlayer?.score?.toLocaleString() || 0} PTS</strong>
            </div>
            <div className="cost-row penalty">
              <span>AFTER HINT:</span>
              <strong>{Math.max(0, (currentUserPlayer?.score || 0) - 10).toLocaleString()} PTS</strong>
            </div>
          </div>

          <div className="hint-modal-actions">
            <Button variant="secondary" size="md" onClick={() => setIsHintModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="md" onClick={handleConfirmHint}>
              Reveal Hint (-10 PTS)
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
