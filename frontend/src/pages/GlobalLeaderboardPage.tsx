import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import worldSvg from '@/assets/world.svg';
import searchSvg from '@/assets/search_.svg';
import { LeaderboardPlayer } from '@/types';
import { LeaderboardAPI } from '@/services/leaderboard.service';
import './GlobalLeaderboardPage.css';

export const GlobalLeaderboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortFilter, setSortFilter] = useState('rank');
  const [currentPage, setCurrentPage] = useState(1);

  const [players, setPlayers] = useState<LeaderboardPlayer[]>([]);
  const [topThree, setTopThree] = useState<LeaderboardPlayer[]>([]);
  const [myPosition, setMyPosition] = useState<LeaderboardPlayer | null>(null);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);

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
    const fetchInitial = async () => {
      const [topRes, myPos] = await Promise.all([
        LeaderboardAPI.getLeaderboard({ page: 1, limit: 3, sort: 'rank' }),
        LeaderboardAPI.getMyPosition()
      ]);
      if (topRes && topRes.data) setTopThree(topRes.data);
      if (myPos) setMyPosition(myPos);
    };
    fetchInitial();
  }, []);

  // Fetch leaderboard data
  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      const res = await LeaderboardAPI.getLeaderboard({
        page: currentPage,
        limit: 10,
        search: debouncedSearch,
        sort: sortFilter,
        category: categoryFilter !== 'all' ? categoryFilter : undefined
      });
      if (res && res.data) {
        setPlayers(res.data);
        setTotalPages(res.totalPages);
      }
      setLoading(false);
    };
    fetchLeaderboard();
  }, [currentPage, debouncedSearch, sortFilter, categoryFilter]);

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCategoryFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSortFilter(e.target.value);
    setCurrentPage(1);
  };

  return (
    <div className="leaderboard-page-wrapper">
      <BackgroundDecoration showVerticalWordTrains verticalOpacity={0.28} />

      <main className="app">
        {/* TOPBAR NAVIGATION */}
        <Navbar />

        {/* HERO */}
        <section className="leaderboard-hero">
          <div className="hero-badge">
            <img src={worldSvg} alt="" className="world-icon" />
            Worldwide Competition
          </div>
          <h1>
            Global <span>Leaderboard</span>
          </h1>
          <p>
            Compete with quiz players from around the world. Climb the rankings, earn
            points, and prove your knowledge.
          </p>
        </section>

        {/* FILTERS */}
        <section className="filters">
          <div className="search-wrapper">
            <img src={searchSvg} alt="Search" className="search-icon" style={{ width: '18px', opacity: 0.6 }} />
            <input
              type="text"
              className="search-input"
              placeholder="Search players by name or username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            value={categoryFilter}
            onChange={handleCategoryChange}
          >
            <option value="all">All Categories</option>
            <option value="technology">Technology</option>
            <option value="development">Development</option>
            <option value="science">Science</option>
            <option value="history">History</option>
            <option value="sports">Sports</option>
            <option value="entertainment">Entertainment</option>
          </select>

          <select
            className="filter-select"
            value={sortFilter}
            onChange={handleSortChange}
          >
            <option value="rank">Sort by: Rank</option>
            <option value="accuracy">Sort by: Accuracy</option>
            <option value="games">Sort by: Games Played</option>
          </select>
        </section>

        {/* PODIUM (TOP 3) */}
        {topThree.length >= 3 && (
          <section className="podium">
            {/* SECOND PLACE */}
            <div className="podium-card second">
              <div className="podium-rank">#2</div>
              <img className="podium-avatar" src={topThree[1].avatarUrl} alt={topThree[1].nickname} />
              <div className="podium-name">{topThree[1].nickname}</div>
              <div className="podium-username">{topThree[1].username}</div>
              <div className="podium-score">{topThree[1].score.toLocaleString()}</div>
              <div className="podium-score-label">POINTS</div>
            </div>

            {/* FIRST PLACE */}
            <div className="podium-card first">
              <div className="podium-rank">#1</div>
              <img className="podium-avatar" src={topThree[0].avatarUrl} alt={topThree[0].nickname} />
              <div className="podium-name">{topThree[0].nickname}</div>
              <div className="podium-username">{topThree[0].username}</div>
              <div className="podium-score">{topThree[0].score.toLocaleString()}</div>
              <div className="podium-score-label">POINTS</div>
            </div>

            {/* THIRD PLACE */}
            <div className="podium-card third">
              <div className="podium-rank">#3</div>
              <img className="podium-avatar" src={topThree[2].avatarUrl} alt={topThree[2].nickname} />
              <div className="podium-name">{topThree[2].nickname}</div>
              <div className="podium-username">{topThree[2].username}</div>
              <div className="podium-score">{topThree[2].score.toLocaleString()}</div>
              <div className="podium-score-label">POINTS</div>
            </div>
          </section>
        )}

        {/* LEADERBOARD TABLE */}
        <section className="leaderboard-card">
          <div className="leaderboard-header">
            <div>Rank</div>
            <div>Player</div>
            <div>Score</div>
            <div>Accuracy</div>
            <div style={{ textAlign: 'right' }}>Games</div>
          </div>

          <div className="leaderboard-rows">
            {loading ? (
              <div style={{ textAlign: 'center', padding: '2rem', opacity: 0.7 }}>Loading players...</div>
            ) : players.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', opacity: 0.7 }}>No players found.</div>
            ) : (
              players.map((player) => (
                <div
                  key={player.rank}
                  className={`leaderboard-row ${player.isCurrentUser ? 'current-user' : ''}`}
                >
                  <div className="rank-cell">
                    <span className="rank-number">#{player.rank}</span>
                    {player.movementType === 'up' && (
                      <span className="rank-movement up">↑ {player.movementValue || 1}</span>
                    )}
                    {player.movementType === 'down' && (
                      <span className="rank-movement down">↓ {player.movementValue || 1}</span>
                    )}
                    {player.movementType === 'same' && (
                      <span className="rank-movement same">•</span>
                    )}
                  </div>

                  <div className="player-cell">
                    <img className="player-avatar" src={player.avatarUrl} alt={player.nickname} />
                    <div>
                      <div className="player-name">{player.nickname}</div>
                      <div className="player-username">{player.username}</div>
                    </div>
                  </div>

                  <div>
                    <div className="score-value">{player.score.toLocaleString()}</div>
                    <div className="stat-label">points</div>
                  </div>

                  <div>
                    <div className="stat-value">{player.accuracy}%</div>
                    <div className="stat-label">accuracy</div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div className="stat-value">{player.gamesPlayed}</div>
                    <div className="stat-label">games</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* YOUR POSITION */}
        {myPosition && (
          <div className="your-position">
            <div className="your-position-left">
              <div>
                <div className="your-position-title">Your Current Position</div>
                <div className="your-position-description">
                  Keep playing to climb higher!
                </div>
              </div>
            </div>
            <div className="your-rank">Rank #{myPosition.rank > 0 ? myPosition.rank : '-'}</div>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && totalPages > 1 && (
          <div className="pagination">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
              .map((page, index, array) => (
                <React.Fragment key={page}>
                  {index > 0 && array[index - 1] !== page - 1 && (
                    <span style={{ padding: '0 10px', color: 'rgba(255,255,255,0.5)' }}>...</span>
                  )}
                  <button
                    className={`page-button ${currentPage === page ? 'active' : ''}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                </React.Fragment>
              ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
