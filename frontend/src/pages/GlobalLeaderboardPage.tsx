import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import worldSvg from '@/assets/world.svg';
import searchSvg from '@/assets/search_.svg';
import winnerBgImg from '@/assets/winner_bg.png';
import secondBgImg from '@/assets/second_bg.png';
import thirdBgImg from '@/assets/third_bg.png';
import { LeaderboardPlayer } from '@/types';
import { LeaderboardAPI } from '@/services/leaderboard.service';
import { Category, CategoryService } from '@/services/category.service';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export const GlobalLeaderboardPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [categories, setCategories] = useState<Category[]>([]);
  const [sortFilter, setSortFilter] = useState('rank');
  const [currentPage, setCurrentPage] = useState(1);

  const [players, setPlayers] = useState<LeaderboardPlayer[]>([]);
  const [topThree, setTopThree] = useState<LeaderboardPlayer[]>([]);
  const [myPosition, setMyPosition] = useState<LeaderboardPlayer | null>(null);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [loadError, setLoadError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    CategoryService.getRootCategories().then((loadedCategories) => {
      if (!cancelled) setCategories(loadedCategories);
    }).catch(() => { if (!cancelled) setCategoryError('Category filters are unavailable. You can still browse all players.'); });
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1); // Reset to first page on search
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch initial data (top 3 and my position)
  useEffect(() => {
    let cancelled = false;
    const fetchInitial = async () => {
      const [topRes, myPos] = await Promise.allSettled([
        LeaderboardAPI.getLeaderboard({ page: 1, limit: 3, sort: 'rank' }),
        LeaderboardAPI.getMyPosition()
      ]);
      if (cancelled) return;
      if (topRes.status === 'fulfilled' && topRes.value?.data) setTopThree(topRes.value.data);
      if (myPos.status === 'fulfilled' && myPos.value) setMyPosition(myPos.value);
    };
    fetchInitial();
    return () => { cancelled = true; };
  }, []);

  // Fetch leaderboard data
  useEffect(() => {
    let cancelled = false;
    const fetchLeaderboard = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const res = await LeaderboardAPI.getLeaderboard({
          page: currentPage,
          limit: 10,
          search: debouncedSearch,
          sort: sortFilter,
          category: categoryFilter !== 'all' ? categoryFilter : undefined
        });
        if (res.error) throw new Error(res.error);
        if (!cancelled && res && res.data) {
          setPlayers(res.data);
          setTotalPages(res.totalPages);
        }
      } catch {
        if (!cancelled) {
          setPlayers([]);
          setLoadError('Unable to load player rankings. Please retry.');
        }
      } finally { if (!cancelled) setLoading(false); }
    };
    fetchLeaderboard();
    return () => { cancelled = true; };
  }, [currentPage, debouncedSearch, sortFilter, categoryFilter, attempt]);

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCategoryFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSortFilter(e.target.value);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden">
      <BackgroundDecoration />

      <div className="w-full max-w-[1400px] mx-auto pt-[25px] pb-[70px] px-[35px] max-[650px]:px-[16px] max-[650px]:pt-[20px] max-[650px]:pb-[50px]">
        {/* TOPBAR NAVIGATION */}
        <Navbar />
        <main id="main-content" tabIndex={-1}>

        {/* HERO */}
        <section className="text-center mb-[30px]">
          <Badge variant="yellow" appearance="subtle" shape="pill" size="custom" className="!gap-[8px] mb-[14px] px-[14px] py-[7px] text-[0.68rem] !font-black !tracking-[0.08em]">
            <img src={worldSvg} alt="" className="w-[14px] h-[14px] object-contain" />
            Worldwide Competition
          </Badge>
          <h1 className="text-[clamp(2.2rem,4.5vw,3.6rem)] font-[950] tracking-[-0.06em] text-white mb-[10px]">
            Global <span className="text-yellow">Leaderboard</span>
          </h1>
          <p className="max-w-[600px] mx-auto text-muted text-[0.88rem] leading-[1.6]">
            Compete with quiz players from around the world. Climb the rankings, earn
            points, and prove your knowledge.
          </p>
        </section>

        {/* FILTERS */}
        {categoryError && <p role="status" className="text-muted mb-[12px]">{categoryError}</p>}
        <section className="flex items-center gap-[12px] mb-[35px] p-[15px] rounded-[16px] border border-border bg-white/5 max-[650px]:flex-col max-[650px]:items-stretch">
          <div className="relative flex-1">
            <Input variant="compact"
              type="text"
              aria-label="Search players by name or username"
              leftIcon={<img src={searchSvg} alt="" className="w-[18px] opacity-60" />}
              placeholder="Search players by name or username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <Select
            aria-label="Filter leaderboard by category"
            className="min-w-[160px] max-[650px]:w-full"
            value={categoryFilter}
            onChange={handleCategoryChange}
          >
            <option value="all">All Categories</option>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>{category.name}</option>
            ))}
          </Select>

          <Select
            aria-label="Sort leaderboard"
            className="min-w-[160px] max-[650px]:w-full"
            value={sortFilter}
            onChange={handleSortChange}
          >
            <option value="rank">Sort by: Rank</option>
            <option value="accuracy">Sort by: Accuracy</option>
            <option value="games">Sort by: Games Played</option>
          </Select>
        </section>

        {/* PODIUM (TOP 3) */}
        {topThree.length >= 3 && (
          <section className="grid grid-cols-3 items-end gap-[20px] max-w-[850px] mx-auto mb-[45px] max-[900px]:gap-[12px] max-[650px]:grid-cols-1 max-[650px]:items-stretch max-[650px]:max-w-[350px]">
            {/* SECOND PLACE */}
            <Card variant="plain" hoverable={false}
              className="relative flex flex-col items-center p-[25px_20px] rounded-[22px] text-center min-h-[245px] bg-cover bg-center max-[650px]:order-2"
              style={{ backgroundImage: `linear-gradient(rgba(25,23,35,0.94), rgba(25,23,35,0.94)), url(${secondBgImg})` }}
            >
              <div className="mb-[14px] text-[#d4d4d8] text-[1.7rem] font-[950]">#2</div>
              <Avatar size={75} className="mb-[12px]" borderClassName="border-[3px] border-[#d4d4d8]"
                src={topThree[1].avatarUrl} 
                name={topThree[1].nickname}
              />
              <div className="text-[0.95rem] font-black text-white">{topThree[1].nickname}</div>
              <div className="mt-[4px] text-muted text-[0.68rem]">{topThree[1].username}</div>
              <div className="mt-[17px] text-yellow text-[1.15rem] font-[950]">{topThree[1].score.toLocaleString()}</div>
              <div className="mt-[2px] text-muted text-[0.62rem]">POINTS</div>
            </Card>

            {/* FIRST PLACE */}
            <Card variant="plain" hoverable={false}
              className="relative flex flex-col items-center rounded-[22px] text-center min-h-[285px] p-[30px_25px] -translate-y-[20px] border-yellow/60 bg-cover bg-center shadow-[0_0_50px_rgba(250,204,21,0.2)] max-[650px]:order-1 max-[650px]:-translate-y-0"
              style={{ backgroundImage: `linear-gradient(rgba(25,23,35,0.94), rgba(25,23,35,0.94)), url(${winnerBgImg})` }}
            >
              <div className="mb-[14px] text-yellow text-[1.7rem] font-[950]">#1</div>
              <Avatar size={75} className="mb-[12px]" borderClassName="border-[3px] border-yellow"
                src={topThree[0].avatarUrl} 
                name={topThree[0].nickname}
              />
              <div className="text-[0.95rem] font-black text-white">{topThree[0].nickname}</div>
              <div className="mt-[4px] text-muted text-[0.68rem]">{topThree[0].username}</div>
              <div className="mt-[17px] text-yellow text-[1.15rem] font-[950]">{topThree[0].score.toLocaleString()}</div>
              <div className="mt-[2px] text-muted text-[0.62rem]">POINTS</div>
            </Card>

            {/* THIRD PLACE */}
            <Card variant="plain" hoverable={false}
              className="relative flex flex-col items-center p-[25px_20px] rounded-[22px] text-center min-h-[220px] bg-cover bg-center max-[650px]:order-3"
              style={{ backgroundImage: `linear-gradient(rgba(25,23,35,0.94), rgba(25,23,35,0.94)), url(${thirdBgImg})` }}
            >
              <div className="mb-[14px] text-[#d97706] text-[1.7rem] font-[950]">#3</div>
              <Avatar size={75} className="mb-[12px]" borderClassName="border-[3px] border-[#d97706]"
                src={topThree[2].avatarUrl} 
                name={topThree[2].nickname}
              />
              <div className="text-[0.95rem] font-black text-white">{topThree[2].nickname}</div>
              <div className="mt-[4px] text-muted text-[0.68rem]">{topThree[2].username}</div>
              <div className="mt-[17px] text-yellow text-[1.15rem] font-[950]">{topThree[2].score.toLocaleString()}</div>
              <div className="mt-[2px] text-muted text-[0.62rem]">POINTS</div>
            </Card>
          </section>
        )}

        {/* LEADERBOARD TABLE */}
        <p role="status" aria-live="polite" className="text-muted mb-[12px]">
          {loading ? 'Loading rankings…' : loadError ? '' : `${players.length} players shown. Page ${currentPage} of ${totalPages}.`}
        </p>
        {loadError && <div role="alert" className="mb-[16px] text-red flex flex-wrap items-center gap-[12px]">
          <p>{loadError}</p><Button variant="secondary" size="sm" onClick={() => setAttempt(value => value + 1)}>Retry rankings</Button>
        </div>}
        <Card as="section" variant="plain" hoverable={false} tabIndex={0} role="region" aria-label="Player rankings. Scroll horizontally to see all columns." className="overflow-x-auto rounded-[22px] bg-white/5">
          <div role="table" aria-label="Global player rankings" aria-colcount={5} className="min-w-[700px]">
          <div role="row" className="grid grid-cols-[80px_3fr_1fr_1fr_1fr] items-center gap-[15px] p-[18px_25px] border-b border-border text-muted text-[0.68rem] font-[850] uppercase tracking-[0.07em]">
            <div role="columnheader">Rank</div>
            <div role="columnheader">Player</div>
            <div role="columnheader">Score</div>
            <div role="columnheader">Accuracy</div>
            <div role="columnheader" style={{ textAlign: 'right' }}>Games</div>
          </div>

          <div role="rowgroup" className="w-full">
            {loading ? (
              <div role="row"><div role="cell" aria-colspan={5}><LoadingSpinner label="Loading players..." /></div></div>
            ) : players.length === 0 ? (
              <div role="row"><div role="cell" aria-colspan={5} className="text-center p-[32px] text-muted">{loadError ? 'Rankings unavailable.' : 'No players found.'}</div></div>
            ) : (
              players.map((player) => (
                <div
                  role="row"
                  key={player.username ? `${player.username}-${player.rank}` : `player-rank-${player.rank}`}
                  className={`grid grid-cols-[80px_3fr_1fr_1fr_1fr] items-center gap-[15px] min-h-[82px] p-[15px_25px] border-b border-white/5 transition-colors duration-200 hover:bg-white/5 last:border-b-0 ${player.isCurrentUser ? 'border-l-[3px] border-l-yellow bg-yellow/10' : ''}`}
                >
                  <div role="cell" className="flex items-center gap-[8px] text-muted text-[0.85rem] font-black">
                    <span className="text-text">#{player.rank}</span>
                    {player.movementType === 'up' && (
                      <span className="text-[0.62rem] text-green">↑ {player.movementValue || 1}</span>
                    )}
                    {player.movementType === 'down' && (
                      <span className="text-[0.62rem] text-red">↓ {player.movementValue || 1}</span>
                    )}
                    {player.movementType === 'same' && (
                      <span className="text-[0.62rem]">•</span>
                    )}
                  </div>

                  <div role="cell" className="flex items-center gap-[13px]">
                    <Avatar size={43}
                      borderClassName={`border-[2px] ${player.isCurrentUser ? 'border-yellow' : 'border-white/10'}`}
                      src={player.avatarUrl} 
                      name={player.nickname}
                    />
                    <div>
                      <div className="text-[0.82rem] font-[850] text-white">{player.nickname}</div>
                      <div className="mt-[3px] text-muted text-[0.66rem]">{player.username}</div>
                    </div>
                  </div>

                  <div role="cell">
                    <div className="text-yellow text-[0.9rem] font-[950]">{player.score.toLocaleString()}</div>
                    <div className="mt-[3px] text-muted text-[0.62rem]">points</div>
                  </div>

                  <div role="cell">
                    <div className="text-text text-[0.82rem] font-[850]">{player.accuracy}%</div>
                    <div className="mt-[3px] text-muted text-[0.62rem]">accuracy</div>
                  </div>

                  <div role="cell" style={{ textAlign: 'right' }}>
                    <div className="text-text text-[0.82rem] font-[850]">{player.gamesPlayed}</div>
                    <div className="mt-[3px] text-muted text-[0.62rem]">games</div>
                  </div>
                </div>
              ))
            )}
          </div>
          </div>
        </Card>

        {/* YOUR POSITION */}
        {myPosition && (
          <div className="flex items-center justify-between gap-[20px] mt-[20px] p-[18px_22px] rounded-[16px] border border-yellow/25 bg-yellow/10 max-[650px]:flex-col max-[650px]:items-start">
            <div className="flex items-center gap-[13px]">
              <div>
                <div className="text-[0.8rem] font-black text-white">Your Current Position</div>
                <div className="mt-[3px] text-muted text-[0.68rem]">
                  Keep playing to climb higher!
                </div>
              </div>
            </div>
            <div className="text-yellow text-[1.35rem] font-[950]">Rank #{myPosition.rank > 0 ? myPosition.rank : '-'}</div>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-center gap-[8px] mt-[25px]">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
              .map((page, index, array) => (
                <React.Fragment key={page}>
                  {index > 0 && array[index - 1] !== page - 1 && (
                    <span style={{ padding: '0 10px', color: 'rgba(255,255,255,0.5)' }}>...</span>
                  )}
                  <Button variant="unstyled" size="custom"
                    className={`w-[36px] h-[36px] rounded-[9px] border border-border text-[0.75rem] font-[850] cursor-pointer transition-colors duration-200 hover:border-yellow hover:text-yellow ${currentPage === page ? 'border-yellow bg-yellow text-[#111]' : 'bg-white/5 text-muted'}`}
                    onClick={() => setCurrentPage(page)}
                    aria-label={`Go to page ${page}`}
                    aria-current={currentPage === page ? 'page' : undefined}
                  >
                    {page}
                  </Button>
                </React.Fragment>
              ))}
          </div>
        )}
      </main>
      </div>

      <Footer />
    </div>
  );
};
