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

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(12);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isHintModalOpen, setIsHintModalOpen] = useState(false);
  const [usedHints, setUsedHints] = useState<Record<string, boolean>>({});

  // Players list on scoreboard
  const [players, setPlayers] = useState<Player[]>([
    {
      id: user?.id || 'usr_1',
      nickname: user?.nickname || 'quizmaster99',
      avatarUrl: user?.avatarUrl || '',
      score: 12850,
      isReady: true,
      isHost: true,
      selectedAnswerIndex: null,
    },
    {
      id: 'usr_2',
      nickname: 'cyber_alex',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      score: 11200,
      isReady: true,
      isHost: false,
      selectedAnswerIndex: null,
    },
    {
      id: 'usr_3',
      nickname: 'neo_matrix',
      avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
      score: 9800,
      isReady: true,
      isHost: false,
      selectedAnswerIndex: null,
    },
  ]);

  // Mock voter selections map revealed only after countdown
  const [voterSelections, setVoterSelections] = useState<Record<string, Player[]>>({});

  const currentQuestion = MOCK_QUESTIONS[currentQuestionIndex];
  const currentUserPlayer = players.find((p) => p.id === user?.id) || players[0];

  // Countdown timer effect
  useEffect(() => {
    if (isRevealed) return;

    if (timerSeconds <= 0) {
      handleRevealPhase();
      return;
    }

    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timerSeconds, isRevealed]);

  // Handle option click
  const handleSelectOption = (optionId: string) => {
    if (selectedOptionId || isRevealed) return;
    setSelectedOptionId(optionId);
    wsService.send('game:answer_submitted', { gameId, optionId, userId: user?.id });
    showToast('Answer submitted! Waiting for question timer...', 'info');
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
      prev.map((p) => (p.id === currentUserPlayer.id ? { ...p, score: Math.max(0, p.score - 10) } : p))
    );

    showToast('AI Hint revealed! -10 PTS deducted.', 'warning');
  };

  // Reveal Phase when countdown finishes
  const handleRevealPhase = () => {
    setIsRevealed(true);

    const selections: Record<string, Player[]> = {};
    players.forEach((p, idx) => {
      const chosenOptId = p.id === user?.id
        ? selectedOptionId || 'opt_1'
        : currentQuestion.options[idx % 4].id;

      if (!selections[chosenOptId]) selections[chosenOptId] = [];
      selections[chosenOptId].push(p);

      if (chosenOptId === currentQuestion.correctOptionId) {
        p.score += 850;
      }
    });

    setVoterSelections(selections);

    setTimeout(() => {
      if (currentQuestionIndex < MOCK_QUESTIONS.length - 1) {
        setCurrentQuestionIndex((prev) => prev + 1);
        setSelectedOptionId(null);
        setIsRevealed(false);
        setTimerSeconds(12);
        setVoterSelections({});
      } else {
        showToast('Game completed! Loading match results...', 'success');
        navigate(`/game/${gameId}/results`);
      }
    }, 4000);
  };

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="game-wrapper">
      <BackgroundDecoration />

      <div className="game-app">
        {/* TOP BAR */}
        <div className="game-topbar">
          <div className="brand">
            <div className="brand-mark">A</div>
            Aitquiz
          </div>

          <div className="game-info">
            <span className="room-name">Cyberpunk Trivia Arena</span>
            <span className="question-counter">
              Question {currentQuestion.number} of {currentQuestion.totalQuestions}
            </span>
          </div>
        </div>

        {/* LIVE SCOREBOARD HEADER */}
        <div className="scoreboard">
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
