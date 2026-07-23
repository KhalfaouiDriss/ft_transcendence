import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PersonalStats } from '@/types';
import './GlobalLeaderboardProgressModal.css';

interface GlobalLeaderboardProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PersonalStats;
  onNavigateHome: () => void;
}

export const GlobalLeaderboardProgressModal: React.FC<GlobalLeaderboardProgressModalProps> = ({
  isOpen,
  onClose,
  stats,
  onNavigateHome,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Global Leaderboard Progress"
      subtitle="Your performance updated your global rank"
      maxWidth="500px"
    >
      <div className="rank-progress-modal-body">
        <div className="rank-badge-banner">
          <Badge variant="yellow" size="md">
            🏆 +{stats.rankGained || 6} Ranks Elevated!
          </Badge>
        </div>

        <div className="rank-delta-row">
          <div className="rank-box old-rank">
            <span>PREVIOUS RANK</span>
            <strong>#{stats.previousRank}</strong>
          </div>

          <div className="rank-arrow">➜</div>

          <div className="rank-box new-rank">
            <span>NEW RANK</span>
            <strong>#{stats.newRank}</strong>
          </div>
        </div>

        <div className="points-summary-box">
          <span>Match Points Earned:</span>
          <strong>+{stats.pointsGained.toLocaleString()} PTS</strong>
        </div>

        <div className="progress-section">
          <div className="progress-label">
            <span>Progress to Rank #{Math.max(1, stats.newRank - 1)}</span>
            <span>72%</span>
          </div>
          <ProgressBar progress={72} color="yellow" height={8} />
        </div>

        <div className="modal-actions" style={{ marginTop: 24 }}>
          <Button variant="secondary" onClick={onClose}>
            Close & Review
          </Button>
          <Button variant="primary" onClick={onNavigateHome}>
            Back to Home →
          </Button>
        </div>
      </div>
    </Modal>
  );
};
