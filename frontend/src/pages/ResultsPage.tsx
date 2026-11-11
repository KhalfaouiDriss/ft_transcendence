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
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

// Import podium background images explicitly for Vite
import winnerBg from '@/assets/winner_bg.png';
import secondBg from '@/assets/second_bg.png';
import thirdBg from '@/assets/third_bg.png';

interface PodiumPlayer {
  rank: number;
  id: string;
  nickname: string;
  avatarUrl: string;
  score: number;
}

export const ResultsPage: React.FC = () => {
  const { user, addNotification } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { gameId } = useParams<{ gameId: string }>();

  const [podium, setPodium] = useState<PodiumPlayer[]>([]);
  const [userRank, setUserRank] = useState<number>(1);
  const [userScore, setUserScore] = useState<number>(0);
  const [totalParticipants, setTotalParticipants] = useState<number>(0);
  const [isRankModalOpen, setIsRankModalOpen] = useState<boolean>(true);
  const [isLoadingResults, setIsLoadingResults] = useState(true);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [resultsError, setResultsError] = useState<string | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Match Breakdown Statistics
  const [personalStats, setPersonalStats] = useState<PersonalStats>({
    score: 0,
    correctAnswers: 0,
    incorrectAnswers: 0,
    accuracy: 0,
    avgSpeedSeconds: 0,
    bestStreak: 0,
    categoryPerformance: {},
    previousRank: null,
    newRank: 0,
    rankGained: null,
    pointsGained: 0,
  });

  useEffect(() => {
    let cancelled = false;
    setIsLoadingResults(true);
    setIsLoadingStats(true);
    setResultsError(null);
    setStatsError(null);

    // 1. Check if real-time players state was passed from GamePage
    const statePlayers: Player[] = location.state?.players;

    if (statePlayers && statePlayers.length > 0) {
      const sorted = [...statePlayers].sort((a, b) => (b.score || 0) - (a.score || 0));
      const formattedPodium: PodiumPlayer[] = sorted.map((p, idx) => ({
        rank: idx + 1,
        id: p.id,
        nickname: p.nickname || 'Player',
        avatarUrl: p.avatarUrl || '',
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
      setIsLoadingResults(false);

      if (gameId) {
        addNotification(
          `Match complete — you finished #${calculatedRank} with ${calculatedScore.toLocaleString()} points.`,
          'success',
          `match-complete-${gameId}`,
        );
      }

      if (gameId) {
        UserService.getMatchPersonalStats(gameId)
          .then((stats) => {
            if (cancelled) return;
            const newRankVal = stats.newRank > 0 ? stats.newRank : calculatedRank;
            const prevRankVal = stats.previousRank > 0 ? stats.previousRank : null;
            const rankGainedVal = prevRankVal == null ? null : prevRankVal - newRankVal;
            const pointsGainedVal = typeof stats.pointsGained === 'number'
              ? stats.pointsGained
              : calculatedScore;

            setPersonalStats((prev) => ({
              ...prev,
              score: calculatedScore,
              pointsGained: pointsGainedVal,
              newRank: newRankVal,
              previousRank: prevRankVal,
              rankGained: rankGainedVal,
              currentTotalScore: stats.currentTotalScore ?? 0,
              correctAnswers: stats.correctAnswers ?? 0,
              incorrectAnswers: stats.incorrectAnswers ?? 0,
              accuracy: stats.accuracy ?? 0,
              avgSpeedSeconds: stats.avgSpeedSeconds ?? 0,
              bestStreak: stats.bestStreak ?? 0,
            }));
          })
          .catch(() => {
            if (!cancelled) setStatsError('Detailed match statistics are unavailable.');
          })
          .finally(() => { if (!cancelled) setIsLoadingStats(false); });
      } else {
        setIsLoadingStats(false);
        setStatsError('Detailed match statistics are unavailable.');
        setPersonalStats((prev) => ({
          ...prev,
          score: calculatedScore,
          pointsGained: calculatedScore,
          newRank: calculatedRank,
          previousRank: null,
          rankGained: null,
        }));
      }
      return () => { cancelled = true; };
    }

    // 2. Fallback: Fetch latest match results from backend API
    if (user?.id) {
      UserService.getUserMatches(user.id)
        .then(async (matches) => {
          if (cancelled) return;
          if (matches && matches.length > 0) {
            const latestMatch = matches[0];
            const formattedPodium: PodiumPlayer[] = (latestMatch.opponents || []).map((opp) => ({
              rank: opp.rank,
              id: opp.name,
              nickname: opp.name,
              avatarUrl: opp.avatar || '',
              score: opp.score || 0,
            }));

            setPodium(formattedPodium);
            setUserRank(latestMatch.userRank || 1);
            setTotalParticipants(formattedPodium.length);

            const me = formattedPodium.find((p) => p.nickname === user.nickname);
            const scoreVal = me ? me.score : formattedPodium[0]?.score || 0;
            setUserScore(scoreVal);
            setIsLoadingResults(false);

            if (gameId) {
              addNotification(
                `Match complete — you finished #${latestMatch.userRank || 1} with ${scoreVal.toLocaleString()} points.`,
                'success',
                `match-complete-${gameId}`,
              );
            }

            if (gameId) {
              await UserService.getMatchPersonalStats(gameId)
                .then((stats) => {
                  if (cancelled) return;
                  const newRankVal = stats.newRank > 0 ? stats.newRank : latestMatch.userRank || 1;
                  const prevRankVal = stats.previousRank > 0 ? stats.previousRank : null;
                  const rankGainedVal = prevRankVal == null ? null : prevRankVal - newRankVal;
                  const pointsGainedVal = typeof stats.pointsGained === 'number'
                    ? stats.pointsGained
                    : scoreVal;

                  setPersonalStats((prev) => ({
                    ...prev,
                    score: scoreVal,
                    pointsGained: pointsGainedVal,
                    newRank: newRankVal,
                    previousRank: prevRankVal,
                    rankGained: rankGainedVal,
                    currentTotalScore: stats.currentTotalScore ?? 0,
                    correctAnswers: stats.correctAnswers ?? 0,
                    incorrectAnswers: stats.incorrectAnswers ?? 0,
                    accuracy: stats.accuracy ?? 0,
                    avgSpeedSeconds: stats.avgSpeedSeconds ?? 0,
                    bestStreak: stats.bestStreak ?? 0,
                  }));
                })
                .catch(() => {
                  if (!cancelled) setStatsError('Detailed match statistics are unavailable.');
                })
                .finally(() => { if (!cancelled) setIsLoadingStats(false); });
            } else {
              setIsLoadingStats(false);
              setStatsError('Detailed match statistics are unavailable.');
              setPersonalStats((prev) => ({
                ...prev,
                score: scoreVal,
                pointsGained: scoreVal,
                newRank: latestMatch.userRank || 1,
                previousRank: null,
                rankGained: null,
              }));
            }
          } else {
            setResultsError('No match results were found.');
            setIsLoadingStats(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setResultsError('Unable to load match results. Please try again.');
            setIsLoadingStats(false);
          }
        })
        .finally(() => { if (!cancelled) setIsLoadingResults(false); });
    } else {
      setResultsError('Sign in to view match results.');
      setIsLoadingResults(false);
      setIsLoadingStats(false);
    }
    return () => { cancelled = true; };
  }, [location.state, user?.id, user?.nickname, addNotification]);

  if (isLoadingResults || resultsError) {
    return (
      <div className="min-h-screen w-full relative overflow-x-hidden">
        <BackgroundDecoration />
        <main id="main-content" tabIndex={-1} className="relative min-h-screen flex flex-col items-center justify-center gap-[20px] p-[24px] text-center outline-none">
          {isLoadingResults ? <LoadingSpinner size="lg" label="Loading match results..." /> : (
            <>
              <p role="status" className="text-muted">{resultsError}</p>
              <Button onClick={() => navigate('/home')}>Back to Home</Button>
            </>
          )}
        </main>
      </div>
    );
  }

  const firstPlace = podium[0] || { rank: 1, nickname: 'Champion', avatarUrl: '', score: userScore };
  const secondPlace = podium[1] || null;
  const thirdPlace = podium[2] || null;

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden">
      <BackgroundDecoration />

      <div className="w-full max-w-[1200px] mx-auto px-[35px] pb-[80px] pt-[40px] max-[700px]:px-[18px]">
        {/* RESULTS HERO HEADER */}
        <div className="text-center mb-[45px]">
          <Badge variant="eyebrow">Match Completed</Badge>
          <h1 className="text-[clamp(2rem,5vw,4rem)] tracking-[-0.07em] leading-none text-white mt-[12px]">Game Leaderboard</h1>
          <p className="max-w-[550px] mx-auto mt-[16px] text-muted leading-[1.6] text-[1.05rem]">
            Congratulations! You finished in <strong className="text-white font-bold">#{userRank} Place</strong> out of {totalParticipants || 1} players with a total score of{' '}
            <strong className="text-white font-bold">{userScore.toLocaleString()} PTS</strong>.
          </p>
        </div>

        {/* 3D PODIUM SECTION */}
        <div className="max-w-[950px] mx-auto mb-[60px] grid grid-cols-[1fr_1.15fr_1fr] items-end gap-[20px] max-[800px]:grid-cols-1 max-[800px]:items-stretch max-[800px]:max-w-[420px]">
          {/* SECOND PLACE */}
          {secondPlace ? (
            <Card variant="podium" hoverable={false} className="flex flex-col items-center text-center gap-[10px] !bg-cover !bg-center max-[800px]:order-2" style={{ backgroundImage: `linear-gradient(135deg, rgba(25, 23, 35, 0.95) 0%, rgba(25, 23, 35, 0.7) 60%, rgba(148, 163, 184, 0.3) 100%), url(${secondBg})` }}>
              <div className="text-[1.5rem]"></div>
              <Avatar src={secondPlace.avatarUrl} name={secondPlace.nickname} size="lg" />
              <strong className="text-[1.1rem] text-white">{secondPlace.nickname}</strong>
              <span className="text-[0.85rem] text-muted">{secondPlace.score.toLocaleString()} PTS</span>
              <div className="w-full p-[12px] rounded-[12px] font-[900] tracking-[0.1em] mt-[10px] bg-slate-200/20 text-slate-200">2ND</div>
            </Card>
          ) : (
            <div className="flex flex-col items-center text-center gap-[10px] opacity-30 max-[800px]:order-2" />
          )}

          {/* FIRST PLACE */}
          <Card variant="podium" hoverable={false} className="flex flex-col items-center text-center gap-[10px] min-h-[330px] border-yellow/55 shadow-[0_20px_70px_rgba(250,204,21,0.15)] !bg-cover !bg-center max-[800px]:order-1 max-[800px]:min-h-auto" style={{ backgroundImage: `linear-gradient(135deg, rgba(25, 23, 35, 0.95) 0%, rgba(25, 23, 35, 0.65) 50%, rgba(250, 204, 21, 0.3) 100%), url(${winnerBg})` }}>
            <div className="text-[1.5rem]"></div>
            <Avatar src={firstPlace.avatarUrl} name={firstPlace.nickname} size="xl" />
            <strong className="text-[1.3rem] text-yellow font-[900]">{firstPlace.nickname}</strong>
            <span className="text-[0.85rem] font-[800] text-yellow-light">{firstPlace.score.toLocaleString()} PTS</span>
            <div className="w-full p-[12px] rounded-[12px] font-[900] tracking-[0.1em] mt-[10px] bg-yellow text-[#111]">1ST</div>
          </Card>

          {/* THIRD PLACE */}
          {thirdPlace ? (
            <Card variant="podium" hoverable={false} className="flex flex-col items-center text-center gap-[10px] !bg-cover !bg-center max-[800px]:order-3" style={{ backgroundImage: `linear-gradient(135deg, rgba(25, 23, 35, 0.95) 0%, rgba(25, 23, 35, 0.75) 60%, rgba(180, 83, 9, 0.3) 100%), url(${thirdBg})` }}>
              <div className="text-[1.5rem]"></div>
              <Avatar src={thirdPlace.avatarUrl} name={thirdPlace.nickname} size="lg" />
              <strong className="text-[1.1rem] text-white">{thirdPlace.nickname}</strong>
              <span className="text-[0.85rem] text-muted">{thirdPlace.score.toLocaleString()} PTS</span>
              <div className="w-full p-[12px] rounded-[12px] font-[900] tracking-[0.1em] mt-[10px] bg-amber-600/20 text-amber-500">3RD</div>
            </Card>
          ) : (
            <div className="flex flex-col items-center text-center gap-[10px] opacity-30 max-[800px]:order-3" />
          )}
        </div>

        {/* PERSONAL MATCH STATISTICS */}
        <section className="mb-[50px]">
          <h2 className="text-[1.5rem] text-white mb-[20px] text-center">Your Game Breakdown</h2>

          {isLoadingStats ? <LoadingSpinner label="Loading match statistics..." /> : statsError ? (
            <p role="status" className="text-center text-muted">{statsError}</p>
          ) : <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[18px]">
            <Card variant="default" className="p-[24px] flex flex-col items-center text-center gap-[8px]">
              <span className="text-[0.82rem] text-muted font-[700]">Accuracy</span>
              <strong className="text-[2rem] text-yellow font-[900]">{personalStats.accuracy}%</strong>
              <span className="text-[0.78rem] text-muted">Percentage</span>
            </Card>

            <Card variant="default" className="p-[24px] flex flex-col items-center text-center gap-[8px]">
              <span className="text-[0.82rem] text-muted font-[700]">Correct Answers</span>
              <strong className="text-[2rem] text-yellow font-[900]">
                {personalStats.correctAnswers} / {personalStats.correctAnswers + personalStats.incorrectAnswers}
              </strong>
              <span className="text-[0.78rem] text-muted">Questions Solved</span>
            </Card>

            <Card variant="default" className="p-[24px] flex flex-col items-center text-center gap-[8px]">
              <span className="text-[0.82rem] text-muted font-[700]">Avg Speed</span>
              <strong className="text-[2rem] text-yellow font-[900]">{personalStats.avgSpeedSeconds}s</strong>
              <span className="text-[0.78rem] text-muted">Per Question</span>
            </Card>

            <Card variant="default" className="p-[24px] flex flex-col items-center text-center gap-[8px]">
              <span className="text-[0.82rem] text-muted font-[700]">Points Earned</span>
              <strong className="text-[2rem] text-yellow font-[900]">+{personalStats.pointsGained.toLocaleString()}</strong>
              <span className="text-[0.78rem] text-muted">Added to Profile</span>
            </Card>
          </div>}
        </section>

        {/* ACTIONS */}
        <div className="flex justify-center gap-[15px] flex-wrap">
          <Button variant="secondary" size="lg" onClick={() => navigate('/home')}>
            ← Back to Home
          </Button>

          <Button variant="outline" size="lg" disabled={isLoadingStats || !!statsError} onClick={() => setIsRankModalOpen(true)}>
            View Rank Progress
          </Button>

          <Button variant="primary" size="lg" onClick={() => navigate(`/profile/${user?.nickname || 'me'}`)}>
            View Profile →
          </Button>
        </div>
      </div>

      {/* RANK PROGRESSION POPUP MODAL */}
      <GlobalLeaderboardProgressModal
        isOpen={isRankModalOpen && !isLoadingStats && !statsError}
        onClose={() => setIsRankModalOpen(false)}
        stats={personalStats}
        onNavigateHome={() => navigate('/home')}
      />
    </div>
  );
};
