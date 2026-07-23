import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PersonalStats } from '@/types';
import './ResultsPage.css';

interface PodiumPlayer {
  rank: number;
  id: string;
  nickname: string;
  avatarUrl: string;
  score: number;
}

const MOCK_PODIUM: PodiumPlayer[] = [
  {
    rank: 1,
    id: 'usr_1',
    nickname: 'quizmaster99',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    score: 3400,
  },
  {
    rank: 2,
    id: 'usr_2',
    nickname: 'cyber_alex',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    score: 2550,
  },
  {
    rank: 3,
    id: 'usr_3',
    nickname: 'neo_matrix',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
    score: 1700,
  },
];

const MOCK_PERSONAL_STATS: PersonalStats & { rankGained: number } = {
  score: 3400,
  correctAnswers: 4,
  incorrectAnswers: 0,
  accuracy: 100,
  avgSpeedSeconds: 3.2,
  bestStreak: 4,
  categoryPerformance: {
    'Technology & AI': 100,
    'Programming & Web': 100,
    'Computer Science': 100,
    'Cybersecurity': 100,
  },
  previousRank: 48,
  newRank: 42,
  rankGained: 6,
  pointsGained: 3400,
};

export const ResultsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="results-wrapper">
      <BackgroundDecoration />

      <div className="app-container">
        {/* HEADER */}
        <div className="results-topbar">
          <Link to="/home" className="brand" style={{ textDecoration: 'none', color: 'white' }}>
            <div className="brand-mark">A</div>
            Aitquiz
          </Link>

          <Link to={`/profile/${user?.nickname || 'quizmaster99'}`}>
            <Avatar src={user?.avatarUrl} name={user?.nickname || 'User'} size="md" />
          </Link>
        </div>

        {/* RESULTS HERO HEADER */}
        <div className="results-header">
          <Badge variant="eyebrow">Match Completed</Badge>
          <h1>Game Leaderboard</h1>
          <p>
            Congratulations! You finished in <strong>1st Place</strong> with a total score of{' '}
            <strong>3,400 PTS</strong>.
          </p>
        </div>

        {/* 3D PODIUM SECTION */}
        <div className="podium">
          {/* SECOND PLACE */}
          <Card variant="podium" hoverable={false} className="podium-player second">
            <div className="podium-crown"></div>
            <Avatar src={MOCK_PODIUM[1].avatarUrl} name={MOCK_PODIUM[1].nickname} size="lg" />
            <strong className="player-nick">{MOCK_PODIUM[1].nickname}</strong>
            <span className="player-pts">{MOCK_PODIUM[1].score.toLocaleString()} PTS</span>
            <div className="step-bar step-2">2ND</div>
          </Card>

          {/* FIRST PLACE */}
          <Card variant="podium" hoverable={false} className="podium-player first">
            <div className="podium-crown gold-crown"></div>
            <Avatar src={MOCK_PODIUM[0].avatarUrl} name={MOCK_PODIUM[0].nickname} size="xl" />
            <strong className="player-nick gold-nick">{MOCK_PODIUM[0].nickname}</strong>
            <span className="player-pts gold-pts">{MOCK_PODIUM[0].score.toLocaleString()} PTS</span>
            <div className="step-bar step-1">1ST</div>
          </Card>

          {/* THIRD PLACE */}
          <Card variant="podium" hoverable={false} className="podium-player third">
            <div className="podium-crown"></div>
            <Avatar src={MOCK_PODIUM[2].avatarUrl} name={MOCK_PODIUM[2].nickname} size="lg" />
            <strong className="player-nick">{MOCK_PODIUM[2].nickname}</strong>
            <span className="player-pts">{MOCK_PODIUM[2].score.toLocaleString()} PTS</span>
            <div className="step-bar step-3">3RD</div>
          </Card>
        </div>

        {/* PERSONAL MATCH STATISTICS */}
        <section className="stats-section">
          <h2>Your Game Breakdown</h2>

          <div className="stats-cards-grid">
            <Card variant="default" className="stat-card">
              <div className="stat-icon"></div>
              <span className="stat-title">Accuracy</span>
              <strong className="stat-val">{MOCK_PERSONAL_STATS.accuracy}%</strong>
              <span className="stat-sub">4 / 4 Correct</span>
            </Card>

            <Card variant="default" className="stat-card">
              <div className="stat-icon"></div>
              <span className="stat-title">Avg Speed</span>
              <strong className="stat-val">{MOCK_PERSONAL_STATS.avgSpeedSeconds}s</strong>
              <span className="stat-sub">Per Question</span>
            </Card>

            <Card variant="default" className="stat-card">
              <div className="stat-icon"></div>
              <span className="stat-title">Best Streak</span>
              <strong className="stat-val">{MOCK_PERSONAL_STATS.bestStreak}</strong>
              <span className="stat-sub">Consecutive Correct</span>
            </Card>

            <Card variant="default" className="stat-card">
              <div className="stat-icon"></div>
              <span className="stat-title">Points Earned</span>
              <strong className="stat-val">+{MOCK_PERSONAL_STATS.pointsGained}</strong>
              <span className="stat-sub">Added to Profile</span>
            </Card>
          </div>
        </section>

        {/* ACTIONS */}
        <div className="results-actions">
          <Button variant="secondary" size="lg" onClick={() => navigate('/home')}>
            ← Back to Home
          </Button>

          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate('/leaderboard')}
          >
            Go to global leaderboard
          </Button>

          <Button variant="primary" size="lg" onClick={() => navigate(`/profile/${user?.nickname || 'quizmaster99'}`)}>
            View Profile →
          </Button>
        </div>
      </div>
    </div>
  );
};
