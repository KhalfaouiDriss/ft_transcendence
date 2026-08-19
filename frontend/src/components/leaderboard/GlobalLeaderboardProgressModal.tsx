import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PersonalStats } from '@/types';
import { LeaderboardAPI } from '@/services/leaderboard.service';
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
  const [topScore, setTopScore] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      LeaderboardAPI.getLeaderboard({ page: 1, limit: 1 })
        .then((res) => {
          if (res.data && res.data.length > 0) {
            setTopScore(res.data[0].score);
          }
        })
        .catch(() => {
          setTopScore(0);
        });
    }
  }, [isOpen]);

  const rankChange = stats.rankGained ?? 0;
  const currentScore = stats.currentTotalScore ?? 0;
  const progressPercent = topScore > 0 ? Math.min(100, (currentScore / topScore) * 100) : 0;

  // Determine badge variant and label based on rank change direction
  let badgeVariant: 'yellow' | 'red' | 'outline' = 'outline';
  let badgeLabel = 'Rank Maintained';
  if (rankChange > 0) {
    badgeVariant = 'yellow';
    badgeLabel = `+${rankChange} Rank${rankChange > 1 ? 's' : ''} Elevated!`;
  } else if (rankChange < 0) {
    badgeVariant = 'red';
    badgeLabel = `${Math.abs(rankChange)} Rank${Math.abs(rankChange) > 1 ? 's' : ''} Dropped`;
  }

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
          <Badge variant={badgeVariant} size="md">
            {badgeLabel}
          </Badge>
        </div>

        <div className="rank-delta-row">
          <div className="rank-box old-rank">
            <span>PREVIOUS RANK</span>
            <strong>#{stats.previousRank}</strong>
          </div>

          <div className="rank-arrow">→</div>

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
            <span>Progress to Rank #1</span>
            <span>{Math.round(progressPercent)}%</span>
          </div>
          <ProgressBar progress={progressPercent} color="yellow" height={8} />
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
