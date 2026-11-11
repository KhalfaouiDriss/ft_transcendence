import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PersonalStats } from '@/types';
import { LeaderboardAPI } from '@/services/leaderboard.service';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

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
  const [topScore, setTopScore] = useState<number>(0);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let ignore = false;
    setIsLoadingLeaderboard(true);
    setLeaderboardError(false);
    setTotalPlayers(0);
    setTopScore(0);

    LeaderboardAPI.getLeaderboard({ page: 1, limit: 1 })
      .then((res) => {
        if (!ignore) {
          setTotalPlayers(res.totalElements);
          if (res.data && res.data.length > 0) {
            setTopScore(res.data[0].score);
          }
        }
      })
      .catch(() => {
        if (!ignore) {
          setTotalPlayers(0);
          setTopScore(0);
          setLeaderboardError(true);
        }
      })
      .finally(() => { if (!ignore) setIsLoadingLeaderboard(false); });

    return () => {
      ignore = true;
    };
  }, [isOpen]);

  const hasPreviousRank = stats.previousRank != null && stats.previousRank > 0;
  const rankChange = stats.rankGained ?? 0;
  const currentRank = stats.newRank;

  const userScore = (stats.currentTotalScore && stats.currentTotalScore > 0)
    ? stats.currentTotalScore
    : (stats.score > 0 ? stats.score : (stats.pointsGained > 0 ? stats.pointsGained : 0));

  let progressPercent = 0;
  if (currentRank === 1) {
    progressPercent = 100;
  } else if (topScore > 0 && userScore > 0) {
    progressPercent = Math.min(99, Math.max(1, (userScore / topScore) * 100));
  } else if (totalPlayers > 1 && currentRank > 0) {
    // Fallback: rank distance relative to total players
    progressPercent = Math.max(0, Math.min(99, ((totalPlayers - currentRank + 1) / totalPlayers) * 100));
  }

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
          {isLoadingLeaderboard ? <LoadingSpinner size="sm" variant="inline" label="Loading leaderboard progress..." /> : leaderboardError ? (
            <p role="status" className="text-muted text-[0.8rem]">Leaderboard progress is unavailable.</p>
          ) : (
            <>
              <div className="flex justify-between text-[0.8rem] text-muted">
                <span>Progress to Rank #1</span>
                <span>{Math.round(progressPercent)}%</span>
              </div>
              <ProgressBar label="Progress to rank one" progress={progressPercent} color="yellow" height={8} />
            </>
          )}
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
