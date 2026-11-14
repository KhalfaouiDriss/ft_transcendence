import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '@/app/providers/AuthProvider';
import { useProfileLayout } from '@/layouts/ProfileLayout';
import { Achievement, MatchHistory } from '@/types';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { UserService } from '@/services/user.service';
import { stompService } from '@/services/stomp.service';
import firstBloodImg from '@/assets/first_blod.png';
import winnerBgImg from '@/assets/winner_bg.png';
import secondBgImg from '@/assets/second_bg.png';
import thirdBgImg from '@/assets/third_bg.png';
import accuracyImg from '@/assets/accuracy.png';
import speedImg from '@/assets/speed.png';

export const ProfilePage: React.FC = () => {
  const { user, addNotification } = useAuth();
  const { stats, isLoadingStats, statsError, displayName } = useProfileLayout();
  const [matches, setMatches] = useState<MatchHistory[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [selectedGame, setSelectedGame] = useState<MatchHistory | null>(null);
  const [isAllMatchesModalOpen, setIsAllMatchesModalOpen] = useState(false);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(true);
  const [analyticsErrors, setAnalyticsErrors] = useState({ matches: false, achievements: false });
  const isLoadingProfileData = isLoadingStats || isLoadingAnalytics;
  const profileErrors = { stats: statsError, ...analyticsErrors };

  // Fetch real User Profile Matches and Achievements from Backend with Real-time Auto-Refresh
  useEffect(() => {
    const targetUserId = user?.id;
    if (!targetUserId) {
      setIsLoadingAnalytics(false);
      return;
    }

    let cancelled = false;
    let requestId = 0;
    setMatches([]);
    setAchievements([]);
    setIsLoadingAnalytics(true);
    setAnalyticsErrors({ matches: false, achievements: false });

    const fetchAllProfileData = () => {
      const currentRequest = ++requestId;
      Promise.allSettled([
        UserService.getUserMatches(targetUserId),
        UserService.getUserAchievements(targetUserId),
      ]).then(([matchesRes, achRes]) => {
        if (cancelled || currentRequest !== requestId) return;
        if (matchesRes.status === 'fulfilled') setMatches(matchesRes.value);
        setAnalyticsErrors({
          matches: matchesRes.status === 'rejected',
          achievements: achRes.status === 'rejected',
        });
        if (achRes.status === 'fulfilled') {
          setAchievements(achRes.value);
          achRes.value
            .filter((achievement) => Boolean(achievement.unlockedAt))
            .forEach((achievement) => {
              addNotification(`Achievement unlocked: ${achievement.name}.`, 'achievement', `achievement-${achievement.id}`);
            });
        }
        setIsLoadingAnalytics(false);
      });
    };

    fetchAllProfileData();

    // Auto-refresh when user refocuses tab
    window.addEventListener('focus', fetchAllProfileData);

    // Auto-refresh in real time when a global game/room update event is received over STOMP
    stompService.connect();
    const unsubStomp = stompService.subscribeToPublicRooms(() => {
      fetchAllProfileData();
    });

    return () => {
      cancelled = true;
      window.removeEventListener('focus', fetchAllProfileData);
      unsubStomp();
    };
  }, [user?.id, addNotification]);

  const displayUser = {
    name: displayName,
    globalRank: isLoadingStats ? '—' : stats?.globalRank ?? user?.globalRank ?? '—',
    winRate: stats ? `${Math.round(stats.winRate ?? 0)}%` : '—',
    accuracy: stats ? `${Math.round(stats.accuracy ?? 0)}%` : '—',
    averageSpeed: stats ? `${(stats.averageSpeed ?? 0).toFixed(1)}s` : '—',
    bestStreak: stats?.bestStreak ?? '—',
  };

  // Helper to fallback achievement backgrounds
  const getAchievementBg = (ach: Achievement) => {
    if (ach.bgImage) return ach.bgImage;
    if (ach.name.toLowerCase().includes('first')) return firstBloodImg;
    if (ach.name.toLowerCase().includes('champion') || ach.name.toLowerCase().includes('winner')) return winnerBgImg;
    if (ach.name.toLowerCase().includes('silver')) return secondBgImg;
    if (ach.name.toLowerCase().includes('bronze')) return thirdBgImg;
    if (ach.name.toLowerCase().includes('speed')) return speedImg;
    return accuracyImg;
  };

  return (
    <>
      {/* ANALYTICS SECTION */}
      {isLoadingProfileData && (
        <LoadingSpinner label="Loading profile analytics..." />
      )}
      {!isLoadingProfileData && (
        <section id="analytics">
          {profileErrors.stats && <p role="status" className="mb-[20px] text-muted">Unable to refresh profile statistics. Any previously loaded data is still shown.</p>}
          {/* ROW 1: PLAYER PROGRESS */}
          <div style={{ width: '100%', marginBottom: '20px' }}>
            {/* PLAYER PROGRESS SVG LINE CHART */}
            <Card variant="panel" hoverable={false} className="flex flex-col">
              <div className="flex items-center justify-between mb-[20px]">
                <h2 className="text-[1rem] tracking-[-0.03em] text-white font-[850]">Player Progress</h2>
                <span className="text-muted text-[0.7rem]">Score History</span>
              </div>

              <div className="chart-container" style={{ width: '100%', height: '300px' }}>
                {(() => {
                  const displayHistory = (stats?.scoreHistory || []).slice(-5);
                  if (displayHistory.length === 0) {
                    return (
                      <div className="empty-history-text" style={{ padding: '20px', color: 'var(--text-secondary)', textAlign: 'center', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {profileErrors.stats ? 'Score history is unavailable.' : 'No score history recorded yet. Play games to track progress!'}
                      </div>
                    );
                  }
                  return (
                    <ResponsiveContainer width="100%" height="100%" minWidth={100} minHeight={250}>
                      <AreaChart data={displayHistory} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--yellow)" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="var(--yellow)" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.1)" />
                        <XAxis dataKey="date" stroke="rgba(255,255,255,0.3)" tick={{fill: 'var(--muted)'}} />
                        <YAxis stroke="rgba(255,255,255,0.3)" tick={{fill: 'var(--muted)'}} />
                        <Tooltip
                          contentStyle={{ backgroundColor: 'var(--card-bg)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px' }}
                          itemStyle={{ color: 'var(--text-primary)' }}
                        />
                        <Area type="monotone" dataKey="score" stroke="var(--yellow)" fillOpacity={1} fill="url(#colorScore)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  );
                })()}
              </div>

              {!!stats?.scoreHistory?.length && (
                <details className="mt-[12px] text-muted text-[0.85rem]">
                  <summary className="cursor-pointer text-yellow">View score history as a table</summary>
                  <table className="w-full mt-[10px] text-left">
                    <caption className="sr-only">Scores from your five most recent games</caption>
                    <thead><tr><th scope="col">Game</th><th scope="col">Score</th></tr></thead>
                    <tbody>{stats.scoreHistory.slice(-5).map((entry, index) => (
                      <tr key={index}><th scope="row" className="font-normal">{entry.date}</th><td>{entry.score}</td></tr>
                    ))}</tbody>
                  </table>
                </details>
              )}

              <div className="flex justify-between mt-[10px] text-muted text-[0.65rem]">
                <span>Recent Games</span>
                <span>Current Rank: #{displayUser.globalRank}</span>
              </div>
            </Card>


          </div>

          {/* ROW 2: 4 METRIC ANALYTICS CARDS */}
          <div className="grid grid-cols-4 gap-[15px] mt-[20px] max-[900px]:grid-cols-2 max-[600px]:grid-cols-1">
            <Card variant="metric" hoverable={false}>
              <div className="text-muted text-[0.7rem]">Average Speed</div>
              <div className="mt-[7px] text-yellow text-[1.6rem] font-[950]">{displayUser.averageSpeed}</div>
              <div className="mt-[5px] text-green text-[0.7rem] font-[800]">Response time</div>
            </Card>

            <Card variant="metric" hoverable={false}>
              <div className="text-muted text-[0.7rem]">Accuracy</div>
              <div className="mt-[7px] text-yellow text-[1.6rem] font-[950]">{displayUser.accuracy}</div>
              <div className="mt-[5px] text-green text-[0.7rem] font-[800]">Correct answers</div>
            </Card>

            <Card variant="metric" hoverable={false}>
              <div className="text-muted text-[0.7rem]">Best Streak</div>
              <div className="mt-[7px] text-yellow text-[1.6rem] font-[950]">{displayUser.bestStreak}</div>
              <div className="mt-[5px] text-green text-[0.7rem] font-[800]">Consecutive correct</div>
            </Card>

            <Card variant="metric" hoverable={false}>
              <div className="text-muted text-[0.7rem]">Win Rate</div>
              <div className="mt-[7px] text-yellow text-[1.6rem] font-[950]">{displayUser.winRate}</div>
              <div className="mt-[5px] text-green text-[0.7rem] font-[800]">Victory ratio</div>
            </Card>
          </div>

          {/* ROW 3: CATEGORY PERFORMANCE & RECENT GAMES */}
          <div className="grid grid-cols-[1.4fr_1fr] gap-[20px] max-[900px]:grid-cols-1" style={{ marginTop: '20px' }}>
            {/* CATEGORY PERFORMANCE */}
            <Card variant="panel" hoverable={false} className="flex flex-col">
              <div className="flex items-center justify-between mb-[20px]">
                <h2 className="text-[1rem] tracking-[-0.03em] text-white font-[850]">Category Performance</h2>
                <span className="text-muted text-[0.7rem]">Accuracy</span>
              </div>

              <div className="flex flex-col gap-[16px] flex-1 justify-evenly">
                {stats?.categoryStats && stats.categoryStats.length > 0 ? (
                  stats.categoryStats.map((cat, idx) => {
                    const perc = Math.round(cat.accuracy ?? cat.winRate ?? 0);
                    return (
                      <div key={cat.category || `cat-${idx}`}>
                        <div className="flex justify-between mb-[7px]">
                          <div className="text-[0.8rem] font-[800] text-white">{cat.category}</div>
                          <div className="text-yellow text-[0.75rem] font-[900]">{perc}%</div>
                        </div>
                        <ProgressBar
                          progress={perc}
                          label={`${cat.category} accuracy`}
                          role="meter"
                          color="gradient"
                          height={8}
                        />
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: '20px', color: 'var(--text-secondary)' }}>
                    {profileErrors.stats ? 'Category statistics are unavailable.' : 'No category stats available yet.'}
                  </div>
                )}
              </div>
            </Card>

            {/* RECENT GAMES */}
            <Card variant="panel" hoverable={false} className="flex flex-col">
              <div className="flex items-center justify-between mb-[20px]">
                <h2 className="text-[1rem] tracking-[-0.03em] text-white font-[850]">Recent Games</h2>
              </div>

              <div className="flex flex-col gap-[10px] flex-1 justify-evenly">
                {matches && matches.length > 0 ? (
                  <>
                    {matches.slice(0, 4).map((game) => (
                      <Button variant="unstyled" size="custom"
                        key={game.id}
                        className="w-full text-left flex items-center justify-between p-[14px] rounded-[12px] bg-white/5 cursor-pointer"
                        onClick={() => setSelectedGame(game)}
                      >
                        <div className="flex items-center gap-[12px]">
                          <div>
                            <div className="text-[0.8rem] font-[800] text-white">{game.name}</div>
                            <div className="mt-[3px] text-muted text-[0.65rem]">{game.date}</div>
                          </div>
                        </div>
                        <div className="text-yellow text-[0.85rem] font-[900]">#{game.userRank}</div>
                      </Button>
                    ))}
                    {matches.length > 4 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsAllMatchesModalOpen(true)}
                        style={{ width: '100%', marginTop: '10px' }}
                      >
                        View All
                      </Button>
                    )}
                  </>
                ) : (
                  <div style={{ padding: '20px', color: 'var(--text-secondary)' }}>
                    {profileErrors.matches ? 'Unable to load recent matches.' : 'No recent matches played yet.'}
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* ACHIEVEMENTS SECTION */}
          <Card variant="panel" hoverable={false} className="flex flex-col" style={{ marginTop: '20px' }}>
            <div className="flex items-center justify-between mb-[20px]">
              <h2 className="text-[1rem] tracking-[-0.03em] text-white font-[850]">Achievements</h2>
            </div>
            <div className="achievements-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '15px', marginTop: '15px' }}>
              {achievements && achievements.length > 0 ? (
                achievements.map((ach) => {
                  const bg = getAchievementBg(ach);
                  return (
                    <Card variant="plain" hoverable={false} key={ach.id} className={`achievement-card ${ach.unlockedAt ? 'unlocked' : 'locked'}`} style={{ background: bg ? `linear-gradient(rgba(0,0,0,0.92), rgba(0,0,0,0.92)), url(${bg})` : 'var(--card-bg)', backgroundSize: 'cover', backgroundPosition: 'center', padding: '15px', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', border: ach.unlockedAt ? '1px solid var(--yellow)' : '1px solid transparent' }}>
                      <span className="text-[0.75rem] text-muted">{ach.unlockedAt ? 'Unlocked' : 'Locked'}</span>
                      {ach.icon && <div className="achievement-icon" style={{ fontSize: '2rem', marginBottom: '10px' }}>{ach.icon}</div>}
                      <div className="achievement-info" style={{ marginTop: ach.icon ? '0' : '30px' }}>
                        <div className="achievement-name" style={{ fontWeight: 'bold', marginBottom: '5px' }}>{ach.name}</div>
                        <div className="achievement-desc" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{ach.description}</div>
                      </div>
                    </Card>
                  );
                })
              ) : (
                <div style={{ padding: '20px', color: 'var(--text-secondary)', gridColumn: '1 / -1' }}>
                  {profileErrors.achievements ? 'Unable to load achievements.' : 'No achievements unlocked yet. Keep playing to earn badges!'}
                </div>
              )}
            </div>
          </Card>
        </section>
      )}

      <Modal 
        isOpen={!!selectedGame} 
        onClose={() => setSelectedGame(null)} 
        title={selectedGame ? `Match Results: ${selectedGame.name}` : ''}
        maxWidth="520px"
      >
        {selectedGame && (
          <div className="flex flex-col gap-[12px] pt-[5px]">
            <div className="text-[0.75rem] text-yellow font-[800] uppercase tracking-[0.08em] mb-[4px]">Played {selectedGame.date}</div>
            <div className="flex flex-col gap-[10px]">
              {selectedGame.opponents && selectedGame.opponents.map((opp) => {
                const isUser = opp.name === displayUser.name;
                return (
                  <div 
                    key={`${opp.name}-${opp.rank}`} 
                    className={`flex items-center justify-between p-[12px_16px] rounded-[14px] bg-white/5 border transition-all duration-200 hover:bg-white/10 hover:border-white/15 hover:-translate-y-[1px] ${isUser ? 'bg-[linear-gradient(90deg,rgba(250,204,21,0.12),rgba(139,92,246,0.1))] border-yellow/35 shadow-[0_4px_15px_rgba(250,204,21,0.08)]' : 'border-white/10'}`}
                  >
                    <div className="flex items-center gap-[12px]">
                      <Avatar src={opp.avatar} name={opp.name} size={40} borderClassName={`border-[2px] ${isUser ? 'border-yellow' : 'border-white/15'}`} />
                      <div className="flex flex-col">
                        <span className="text-[0.9rem] font-[800] text-white">{opp.name} {isUser ? '(You)' : ''}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-[12px]">
                      <span className="text-[0.85rem] font-[900] text-yellow w-[32px] h-[32px] rounded-[10px] bg-yellow/15 border border-yellow/30 flex items-center justify-center">#{opp.rank}</span>
                      <span className="text-[0.9rem] font-[850] text-white">{(opp.score || 0).toLocaleString()} pts</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>

      {/* All Matches Modal */}
      <Modal
        isOpen={isAllMatchesModalOpen}
        onClose={() => setIsAllMatchesModalOpen(false)}
        title="All Recent Games"
      >
        <div style={{ maxHeight: '60vh', overflowY: 'auto', paddingRight: '10px' }}>
          {matches.map((game) => (
            <Button variant="unstyled" size="custom"
              key={game.id} 
              className="w-full text-left flex items-center justify-between p-[14px] rounded-[12px] bg-white/5 cursor-pointer mb-[8px]"
              onClick={() => {
                setIsAllMatchesModalOpen(false);
                setSelectedGame(game);
              }}
            >
              <div className="flex items-center gap-[12px]">
                <div>
                  <div className="text-[0.8rem] font-[800] text-white">{game.name}</div>
                  <div className="mt-[3px] text-muted text-[0.65rem]">{game.date}</div>
                </div>
              </div>
              <div className="text-yellow text-[0.85rem] font-[900]">#{game.userRank}</div>
            </Button>
          ))}
        </div>
      </Modal>
    </>
  );
};
