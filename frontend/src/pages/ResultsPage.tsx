import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Player, PersonalStats } from '@/types';
import { UserService } from '@/services/user.service';
import { GlobalLeaderboardProgressModal } from '@/components/leaderboard/GlobalLeaderboardProgressModal';
import './ResultsPage.css';

interface PodiumPlayer {
  rank: number;
  id: string;
  nickname: string;
  avatarUrl: string;
  score: number;
}

export const ResultsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { gameId } = useParams<{ gameId: string }>();

  const [podium, setPodium] = useState<PodiumPlayer[]>([]);
  const [userRank, setUserRank] = useState<number>(1);
  const [userScore, setUserScore] = useState<number>(0);
  const [totalParticipants, setTotalParticipants] = useState<number>(0);
  const [isRankModalOpen, setIsRankModalOpen] = useState<boolean>(true);

  // Match Breakdown Statistics
  const [personalStats, setPersonalStats] = useState<PersonalStats>({
    score: 0,
    correctAnswers: 0,
    incorrectAnswers: 0,
    accuracy: 0,
    avgSpeedSeconds: 0,
    bestStreak: 0,
    categoryPerformance: {},
    previousRank: user?.globalRank || 1,
    newRank: user?.globalRank || 1,
    rankGained: 0,
    pointsGained: 0,
  });

  useEffect(() => {
    // 1. Check if real-time players state was passed from GamePage
    const statePlayers: Player[] = location.state?.players;

    if (statePlayers && statePlayers.length > 0) {
      const sorted = [...statePlayers].sort((a, b) => (b.score || 0) - (a.score || 0));
      const formattedPodium: PodiumPlayer[] = sorted.map((p, idx) => ({
        rank: idx + 1,
        id: p.id,
        nickname: p.nickname || 'Player',
        avatarUrl: p.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        score: p.score || 0,
      }));

      setPodium(formattedPodium);
      setTotalParticipants(formattedPodium.length);

      const meIdx = formattedPodium.findIndex(
        (p) => String(p.id).toLowerCase() === String(user?.id).toLowerCase()
      );

      const calculatedRank = meIdx !== -1 ? meIdx + 1 : 1;
      const calculatedScore = meIdx !== -1 ? formattedPodium[meIdx].score : formattedPodium[0]?.score || 0;

      setUserRank(calculatedRank);
      setUserScore(calculatedScore);

      if (gameId) {
        UserService.getMatchPersonalStats(gameId)
          .then((stats) => {
            const newRankVal = stats.newRank || calculatedRank;
            const prevRankVal = user?.globalRank && user.globalRank !== newRankVal
              ? user.globalRank
              : (stats.previousRank || newRankVal);
            const rankGainedVal = prevRankVal - newRankVal;

            setPersonalStats((prev) => ({
              ...prev,
              score: calculatedScore,
              pointsGained: stats.pointsGained || calculatedScore,
              newRank: newRankVal,
              previousRank: prevRankVal,
              rankGained: rankGainedVal,
              currentTotalScore: stats.currentTotalScore || 0,
              correctAnswers: stats.correctAnswers || 0,
              incorrectAnswers: stats.incorrectAnswers || 0,
              accuracy: stats.accuracy || 0,
              avgSpeedSeconds: stats.avgSpeedSeconds || 0,
              bestStreak: stats.bestStreak || 0,
            }));
          })
          .catch(() => {
            // Keep the derived scoreboard visible if detailed stats are unavailable.
          });
      } else {
        setPersonalStats((prev) => ({
          ...prev,
          score: calculatedScore,
          pointsGained: calculatedScore,
          newRank: calculatedRank,
          previousRank: user?.globalRank || calculatedRank,
          rankGained: (user?.globalRank || calculatedRank) - calculatedRank,
        }));
      }
      return;
    }

    // 2. Fallback: Fetch latest match results from backend API
    if (user?.id) {
      UserService.getUserMatches(user.id)
        .then((matches) => {
          if (matches && matches.length > 0) {
            const latestMatch = matches[0];
            const formattedPodium: PodiumPlayer[] = (latestMatch.opponents || []).map((opp) => ({
              rank: opp.rank,
              id: opp.name,
              nickname: opp.name,
              avatarUrl: opp.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
              score: opp.score || 0,
            }));

            setPodium(formattedPodium);
            setUserRank(latestMatch.userRank || 1);
            setTotalParticipants(formattedPodium.length);

            const me = formattedPodium.find((p) => p.nickname === user.nickname);
            const scoreVal = me ? me.score : formattedPodium[0]?.score || 0;
            setUserScore(scoreVal);

            if (gameId) {
              UserService.getMatchPersonalStats(gameId)
                .then((stats) => {
                  const newRankVal = stats.newRank || latestMatch.userRank || 1;
                  const prevRankVal = user?.globalRank && user.globalRank !== newRankVal
                    ? user.globalRank
                    : (stats.previousRank || newRankVal);
                  const rankGainedVal = prevRankVal - newRankVal;

                  setPersonalStats((prev) => ({
                    ...prev,
                    score: scoreVal,
                    pointsGained: stats.pointsGained || scoreVal,
                    newRank: newRankVal,
                    previousRank: prevRankVal,
                    rankGained: rankGainedVal,
                    currentTotalScore: stats.currentTotalScore || 0,
                    correctAnswers: stats.correctAnswers || 0,
                    incorrectAnswers: stats.incorrectAnswers || 0,
                    accuracy: stats.accuracy || 0,
                    avgSpeedSeconds: stats.avgSpeedSeconds || 0,
                    bestStreak: stats.bestStreak || 0,
                  }));
                })
                .catch(() => {
                  // Keep the fallback match summary visible if detailed stats are unavailable.
                });
            } else {
              setPersonalStats((prev) => ({
                ...prev,
                score: scoreVal,
                pointsGained: scoreVal,
                newRank: latestMatch.userRank || 1,
                previousRank: user?.globalRank || latestMatch.userRank || 1,
                rankGained: (user?.globalRank || latestMatch.userRank || 1) - (latestMatch.userRank || 1),
              }));
            }
          }
        })
        .catch(() => {
          // Results can still render with the current user's fallback values.
        });
    }
  }, [location.state, user?.id, user?.nickname, user?.globalRank]);

  const firstPlace = podium[0] || { rank: 1, nickname: 'Champion', avatarUrl: '', score: userScore };
  const secondPlace = podium[1] || null;
  const thirdPlace = podium[2] || null;

  return (
    <div className="results-wrapper">
      <BackgroundDecoration />

      <div className="app-container" style={{ paddingTop: '40px' }}>
        {/* RESULTS HERO HEADER */}
        <div className="results-header">
          <Badge variant="eyebrow">Match Completed</Badge>
          <h1>Game Leaderboard</h1>
          <p>
            Congratulations! You finished in <strong>#{userRank} Place</strong> out of {totalParticipants || 1} players with a total score of{' '}
            <strong>{userScore.toLocaleString()} PTS</strong>.
          </p>
        </div>

        {/* 3D PODIUM SECTION */}
        <div className="podium">
          {/* SECOND PLACE */}
          {secondPlace ? (
            <Card variant="podium" hoverable={false} className="podium-player second">
              <div className="podium-crown"></div>
              <Avatar src={secondPlace.avatarUrl} name={secondPlace.nickname} size="lg" />
              <strong className="player-nick">{secondPlace.nickname}</strong>
              <span className="player-pts">{secondPlace.score.toLocaleString()} PTS</span>
              <div className="step-bar step-2">2ND</div>
            </Card>
          ) : (
            <div className="podium-player second empty-podium" style={{ opacity: 0.3 }} />
          )}

          {/* FIRST PLACE */}
          <Card variant="podium" hoverable={false} className="podium-player first">
            <div className="podium-crown gold-crown"></div>
            <Avatar src={firstPlace.avatarUrl} name={firstPlace.nickname} size="xl" />
            <strong className="player-nick gold-nick">{firstPlace.nickname}</strong>
            <span className="player-pts gold-pts">{firstPlace.score.toLocaleString()} PTS</span>
            <div className="step-bar step-1">1ST</div>
          </Card>

          {/* THIRD PLACE */}
          {thirdPlace ? (
            <Card variant="podium" hoverable={false} className="podium-player third">
              <div className="podium-crown"></div>
              <Avatar src={thirdPlace.avatarUrl} name={thirdPlace.nickname} size="lg" />
              <strong className="player-nick">{thirdPlace.nickname}</strong>
              <span className="player-pts">{thirdPlace.score.toLocaleString()} PTS</span>
              <div className="step-bar step-3">3RD</div>
            </Card>
          ) : (
            <div className="podium-player third empty-podium" style={{ opacity: 0.3 }} />
          )}
        </div>

        {/* PERSONAL MATCH STATISTICS */}
        <section className="stats-section">
          <h2>Your Game Breakdown</h2>

          <div className="stats-cards-grid">
            <Card variant="default" className="stat-card">
              <span className="stat-title">Accuracy</span>
              <strong className="stat-val">{personalStats.accuracy}%</strong>
              <span className="stat-sub">Percentage</span>
            </Card>

            <Card variant="default" className="stat-card">
              <span className="stat-title">Correct Answers</span>
              <strong className="stat-val">
                {personalStats.correctAnswers} / {personalStats.correctAnswers + personalStats.incorrectAnswers}
              </strong>
              <span className="stat-sub">Questions Solved</span>
            </Card>

            <Card variant="default" className="stat-card">
              <span className="stat-title">Avg Speed</span>
              <strong className="stat-val">{personalStats.avgSpeedSeconds}s</strong>
              <span className="stat-sub">Per Question</span>
            </Card>

            <Card variant="default" className="stat-card">
              <span className="stat-title">Points Earned</span>
              <strong className="stat-val">+{personalStats.pointsGained.toLocaleString()}</strong>
              <span className="stat-sub">Added to Profile</span>
            </Card>
          </div>
        </section>

        {/* ACTIONS */}
        <div className="results-actions">
          <Button variant="secondary" size="lg" onClick={() => navigate('/home')}>
            ← Back to Home
          </Button>

          <Button variant="outline" size="lg" onClick={() => setIsRankModalOpen(true)}>
            View Rank Progress
          </Button>

          <Button variant="primary" size="lg" onClick={() => navigate(`/profile/${user?.nickname || 'me'}`)}>
            View Profile →
          </Button>
        </div>
      </div>

      {/* RANK PROGRESSION POPUP MODAL */}
      <GlobalLeaderboardProgressModal
        isOpen={isRankModalOpen}
        onClose={() => setIsRankModalOpen(false)}
        stats={personalStats}
        onNavigateHome={() => navigate('/home')}
      />
    </div>
  );
};
