import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { GlobalLeaderboardProgressModal } from '@/components/leaderboard/GlobalLeaderboardProgressModal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useMatchResults } from '@/hooks/results/useMatchResults';

// Import podium background images explicitly for Vite
import winnerBg from '@/assets/winner_bg.png';
import secondBg from '@/assets/second_bg.png';
import thirdBg from '@/assets/third_bg.png';

export const ResultsPage: React.FC = () => {
  const { user, addNotification } = useAuth();
  const navigate = useNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const { results, stats, currentPlayer, retryResults, retryStats } = useMatchResults(gameId, user?.id);
  const [dismissedMatch, setDismissedMatch] = useState<string | null>(null);
  const canShowRank = Boolean(currentPlayer && stats.data && stats.data.newRank > 0);

  useEffect(() => {
    if (!results.data || !currentPlayer) return;
    addNotification(
      `Match complete — you finished #${currentPlayer.rank} with ${currentPlayer.score.toLocaleString()} points.`,
      'success', `match-complete-${results.data.gameId}`,
    );
  }, [results.data, currentPlayer, addNotification]);

  if (results.loading || !results.data) {
    return (
      <div className="min-h-screen w-full relative overflow-x-hidden">
        <BackgroundDecoration />
        <main id="main-content" tabIndex={-1} className="relative min-h-screen flex flex-col items-center justify-center gap-[20px] p-[24px] text-center outline-none">
          {results.loading ? <LoadingSpinner size="lg" label="Loading match results..." /> : (
            <>
              <p role="alert" className="text-muted">{results.error || 'No match results were found.'}</p>
              <Button onClick={retryResults}>Retry results</Button>
              <Button variant="secondary" onClick={() => navigate('/home')}>Back to Home</Button>
            </>
          )}
        </main>
      </div>
    );
  }

  const podium = results.data.players;
  const firstPlace = podium[0];
  const secondPlace = podium[1] || null;
  const thirdPlace = podium[2] || null;
  const personalStats = stats.data;

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden">
      <BackgroundDecoration />

      <main id="main-content" tabIndex={-1} className="w-full max-w-[1200px] mx-auto px-[35px] pb-[80px] pt-[40px] max-[700px]:px-[18px] outline-none">
        {/* RESULTS HERO HEADER */}
        <div className="text-center mb-[45px]">
          <Badge variant="eyebrow">Match Completed</Badge>
          <h1 className="text-[clamp(2rem,5vw,4rem)] tracking-[-0.07em] leading-none text-white mt-[12px]">Game Leaderboard</h1>
          <p className="max-w-[550px] mx-auto mt-[16px] text-muted leading-[1.6] text-[1.05rem]">
            {currentPlayer ? <>
              Congratulations! You finished in <strong className="text-white font-bold">#{currentPlayer.rank} Place</strong> out of {podium.length} players with a total score of{' '}
              <strong className="text-white font-bold">{currentPlayer.score.toLocaleString()} PTS</strong>.
            </> : 'Your result is unavailable for this match.'}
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
          <Card variant="podium" hoverable={false} className="flex flex-col items-center text-center gap-[10px] min-h-[330px] border-yellow/55 shadow-[0_20px_70px_rgba(250,204,21,0.15)] !bg-cover !bg-center max-[800px]:order-1" style={{ backgroundImage: `linear-gradient(135deg, rgba(25, 23, 35, 0.95) 0%, rgba(25, 23, 35, 0.65) 50%, rgba(250, 204, 21, 0.3) 100%), url(${winnerBg})` }}>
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

          {!currentPlayer ? <p role="status" className="text-center text-muted">Your personal match statistics are unavailable.</p>
            : stats.loading ? <LoadingSpinner label="Loading match statistics..." /> : stats.error || !personalStats ? (
              <div className="flex flex-col items-center gap-[12px]">
                <p role="alert" className="text-center text-muted">{stats.error || 'Detailed match statistics are unavailable.'}</p>
                <Button variant="secondary" onClick={retryStats}>Retry statistics</Button>
              </div>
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

          <Button variant="outline" size="lg" disabled={!canShowRank || stats.loading || !!stats.error} onClick={() => setDismissedMatch(null)}>
            View Rank Progress
          </Button>

          <Button variant="primary" size="lg" onClick={() => navigate(`/profile/${encodeURIComponent(user?.nickname || 'me')}`)}>
            View Profile →
          </Button>
        </div>
      </main>

      {/* RANK PROGRESSION POPUP MODAL */}
      {personalStats && canShowRank && <GlobalLeaderboardProgressModal
        isOpen={dismissedMatch !== results.data.gameId}
        onClose={() => setDismissedMatch(results.data!.gameId)}
        stats={personalStats}
        onNavigateHome={() => navigate('/home')}
      />}
    </div>
  );
};
