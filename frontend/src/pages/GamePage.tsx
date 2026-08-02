import React, { useState, useEffect } from 'react';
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
import { useToast } from '@/components/ui/Toast';
import './GamePage.css';

const MOCK_QUESTIONS: Question[] = [
  {
    id: 'q1',
    number: 1,
    totalQuestions: 4,
    category: 'Technology & AI',
    text: 'Which architectural component in modern AI models allows parallel processing of sequential text token representations?',
    hint: 'Focus on self-attention mechanisms rather than recurrent cell states.',
    timeLimitSeconds: 12,
    correctOptionId: 'opt_2',
    options: [
      { id: 'opt_1', text: 'Recurrent Neural Network (RNN) hidden states' },
      { id: 'opt_2', text: 'Multi-Head Self-Attention Mechanism (Transformer)' },
      { id: 'opt_3', text: 'Convolutional Feature Pooling maps' },
      { id: 'opt_4', text: 'Long Short-Term Memory (LSTM) gates' },
    ],
  },
  {
    id: 'q2',
    number: 2,
    totalQuestions: 4,
    category: 'Programming & Web',
    text: 'In React 18, what new hook allows deferring re-rendering a non-urgent part of the tree until urgent updates have rendered?',
    hint: 'Look for the hook designed specifically to defer non-urgent values.',
    timeLimitSeconds: 12,
    correctOptionId: 'opt_3',
    options: [
      { id: 'opt_1', text: 'useImperativeHandle' },
      { id: 'opt_2', text: 'useInsertionEffect' },
      { id: 'opt_3', text: 'useDeferredValue' },
      { id: 'opt_4', text: 'useLayoutEffect' },
    ],
  },
  {
    id: 'q3',
    number: 3,
    totalQuestions: 4,
    category: 'Computer Science',
    text: 'What is the average time complexity of searching in a balanced Binary Search Tree (BST)?',
    hint: 'In a balanced tree, each comparison divides the search space in half.',
    timeLimitSeconds: 12,
    correctOptionId: 'opt_1',
    options: [
      { id: 'opt_1', text: 'O(log N)' },
      { id: 'opt_2', text: 'O(N)' },
      { id: 'opt_3', text: 'O(1)' },
      { id: 'opt_4', text: 'O(N log N)' },
    ],
  },
  {
    id: 'q4',
    number: 4,
    totalQuestions: 4,
    category: 'Cybersecurity',
    text: 'Which cryptographic algorithm is widely used to establish a shared key over an insecure communication channel?',
    hint: 'This algorithm allows asymmetric secret key exchange without sending private keys.',
    timeLimitSeconds: 12,
    correctOptionId: 'opt_4',
    options: [
      { id: 'opt_1', text: 'AES-256 GCM' },
      { id: 'opt_2', text: 'SHA-3 Hashing' },
      { id: 'opt_3', text: 'HMAC-MD5' },
      { id: 'opt_4', text: 'Diffie-Hellman Key Exchange' },
    ],
  },
];

export const GamePage: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [liveQuestion, setLiveQuestion] = useState<Question | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(15);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isHintModalOpen, setIsHintModalOpen] = useState(false);
  const [usedHints, setUsedHints] = useState<Record<string, boolean>>({});
  const [voterSelections, setVoterSelections] = useState<Record<string, Player[]>>({});

  const [players, setPlayers] = useState<Player[]>([
    {
      id: user?.id || 'usr_1',
      nickname: user?.nickname || 'Player',
      avatarUrl: user?.avatarUrl || '',
      score: 0,
      isReady: true,
      isHost: true,
    },
  ]);

  // Subscribe to real-time game events over WebSockets
  useEffect(() => {
    if (!gameId) return;

    const token = localStorage.getItem('access_token') || localStorage.getItem('token') || 'cookie_auth';
    wsService.subscribeToRoom(gameId, token);

    const unsubscribeQuestion = wsService.on('game:question', (data: any) => {
      const qData = data.question;
      if (qData) {
        const formattedQ: Question = {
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
        setLiveQuestion(formattedQ);
        setCurrentQuestionIndex(data.questionIndex || 0);
        setTimerSeconds(data.timeRemainingSeconds || 15);
        setSelectedOptionId(null);
        setIsRevealed(false);
        setVoterSelections({});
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
        setTimeout(() => navigate(`/game/${gameId}/results`, { state: { players } }), 3000);
      }
    });

    // Fallback: listen for GAME_FINISHED state event in case scores isFinal is missed
    const unsubscribeState = wsService.on('room:state', (event: any) => {
      if (event.type === 'GAME_FINISHED') {
        showToast('Game finished! Loading match summary...', 'success');
        setTimeout(() => navigate(`/game/${gameId}/results`, { state: { players } }), 3000);
      }
    });

    return () => {
      unsubscribeQuestion();
      unsubscribeScores();
      unsubscribeState();
    };
  }, [gameId, navigate, showToast]);

  const currentQuestion = liveQuestion || MOCK_QUESTIONS[currentQuestionIndex] || MOCK_QUESTIONS[0];
  const currentUserPlayer = players.find((p) => String(p.id).toLowerCase() === String(user?.id).toLowerCase()) || players[0];

  // Countdown timer effect
  useEffect(() => {
    if (isRevealed) return;

    if (timerSeconds <= 0) {
      setIsRevealed(true);
      return;
    }

    const interval = setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [timerSeconds, isRevealed]);

  // Handle option click
  const handleSelectOption = (optionId: string) => {
    if (selectedOptionId || isRevealed || !gameId) return;
    setSelectedOptionId(optionId);
    wsService.send('room:answer', { roomCode: gameId, answerId: optionId });
    showToast('Answer submitted! Waiting for question countdown...', 'info');
  };

  // Open hint modal with warning
  const handleRequestHint = () => {
    if (usedHints[currentQuestion.id]) return;
    if (currentUserPlayer.score < 10) {
      showToast('You need at least 10 points to request a hint!', 'warning');
      return;
    }
    setIsHintModalOpen(true);
  };

  // Confirm hint & deduct 10 points
  const handleConfirmHint = () => {
    setIsHintModalOpen(false);
    setUsedHints((prev) => ({ ...prev, [currentQuestion.id]: true }));

    // Deduct 10 points from user score
    setPlayers((prev) =>
      prev.map((p) => (String(p.id).toLowerCase() === String(currentUserPlayer.id).toLowerCase() ? { ...p, score: Math.max(0, p.score - 10) } : p))
    );

    showToast('AI Hint revealed! -10 PTS deducted.', 'warning');
  };

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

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
            progress={(timerSeconds / 12) * 100}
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
                disabled={isRevealed}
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
              <strong>{currentUserPlayer.score.toLocaleString()} PTS</strong>
            </div>
            <div className="cost-row penalty">
              <span>AFTER HINT:</span>
              <strong>{Math.max(0, currentUserPlayer.score - 10).toLocaleString()} PTS</strong>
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
