import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PersonalStats } from '@/types';
import { LeaderboardAPI } from '@/services/leaderboard.service';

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
  const [totalPlayers, setTotalPlayers] = useState<number>(0);

  useEffect(() => {
    if (!isOpen) return;

    let ignore = false;
    setTotalPlayers(0);

    LeaderboardAPI.getLeaderboard({ page: 1, limit: 1 })
      .then((res) => {
        if (!ignore) setTotalPlayers(res.totalElements);
      })
      .catch(() => {
        if (!ignore) setTotalPlayers(0);
      });

    return () => {
      ignore = true;
    };
  }, [isOpen]);

  const hasPreviousRank = stats.previousRank != null && stats.previousRank > 0;
  const rankChange = stats.rankGained ?? 0;
  const currentRank = stats.newRank;
  const progressPercent = currentRank === 1
    ? 100
    : totalPlayers > 1 && currentRank > 0
      ? Math.max(0, Math.min(100, ((totalPlayers - currentRank) / (totalPlayers - 1)) * 100))
      : 0;

  // Determine badge variant and label based on rank change direction
  let badgeVariant: 'yellow' | 'red' | 'outline' = 'outline';
  let badgeLabel = hasPreviousRank ? 'Rank Maintained' : 'New to the leaderboard';
  if (hasPreviousRank && rankChange > 0) {
    badgeVariant = 'yellow';
    badgeLabel = `+${rankChange} Rank${rankChange > 1 ? 's' : ''} Elevated!`;
  } else if (hasPreviousRank && rankChange < 0) {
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
      <div className="flex flex-col gap-[20px] text-center">
        <div className="flex justify-center">
          <Badge variant={badgeVariant} size="md">
            {badgeLabel}
          </Badge>
        </div>

        <div className="flex items-center justify-around gap-[15px] p-[20px] rounded-[18px] bg-white/5 border border-white/10">
          <div className="flex flex-col gap-[4px]">
            <span className="text-[0.72rem] text-muted font-bold">PREVIOUS RANK</span>
            <strong className="text-[1.8rem] text-muted">
              {hasPreviousRank ? `#${stats.previousRank}` : '-'}
            </strong>
          </div>

          <div className="text-[1.5rem] text-yellow">→</div>

          <div className="flex flex-col gap-[4px]">
            <span className="text-[0.72rem] text-muted font-bold">NEW RANK</span>
            <strong className="text-[2.2rem] text-yellow">
              {stats.newRank > 0 ? `#${stats.newRank}` : '-'}
            </strong>
          </div>
        </div>

        <div className="flex items-center justify-between p-[14px_18px] rounded-[12px] bg-yellow/10 border border-yellow/30 text-[0.9rem] text-white">
          <span>Match Points Earned:</span>
          <strong className="text-yellow text-[1.1rem]">+{stats.pointsGained.toLocaleString()} PTS</strong>
        </div>

        <div className="flex flex-col gap-[8px] text-left">
          <div className="flex justify-between text-[0.8rem] text-muted">
            <span>Progress to Rank #1</span>
            <span>{Math.round(progressPercent)}%</span>
          </div>
          <ProgressBar progress={progressPercent} color="yellow" height={8} />
        </div>

        <div className="flex justify-center gap-[12px] mt-[24px]">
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