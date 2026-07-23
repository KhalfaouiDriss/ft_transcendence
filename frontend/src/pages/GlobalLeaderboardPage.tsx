import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import worldSvg from '@/assets/world.svg';
import './GlobalLeaderboardPage.css';

export interface LeaderboardPlayer {
  rank: number;
  nickname: string;
  username: string;
  avatarUrl: string;
  score: number;
  accuracy: number;
  gamesPlayed: number;
  movementType: 'up' | 'down' | 'same';
  movementValue?: number;
  category: string;
  timeframe: 'all-time' | 'monthly' | 'weekly' | 'daily';
  isCurrentUser?: boolean;
}

const MOCK_LEADERBOARD_DATA: LeaderboardPlayer[] = [
  {
    rank: 1,
    nickname: 'Sarah Jenkins',
    username: '@sarahj',
    avatarUrl: 'https://i.pravatar.cc/150?img=1',
    score: 124500,
    accuracy: 96,
    gamesPlayed: 452,
    movementType: 'same',
    category: 'technology',
    timeframe: 'all-time',
  },
  {
    rank: 2,
    nickname: 'Alex Rivera',
    username: '@arivera',
    avatarUrl: 'https://i.pravatar.cc/150?img=2',
    score: 108200,
    accuracy: 94,
    gamesPlayed: 398,
    movementType: 'up',
    movementValue: 1,
    category: 'development',
    timeframe: 'all-time',
  },
  {
    rank: 3,
    nickname: 'David Kim',
    username: '@dkim99',
    avatarUrl: 'https://i.pravatar.cc/150?img=3',
    score: 95400,
    accuracy: 91,
    gamesPlayed: 410,
    movementType: 'down',
    movementValue: 1,
    category: 'science',
    timeframe: 'all-time',
  },
  {
    rank: 4,
    nickname: 'Emma Wilson',
    username: '@emmaw',
    avatarUrl: 'https://i.pravatar.cc/150?img=5',
    score: 91850,
    accuracy: 92,
    gamesPlayed: 381,
    movementType: 'up',
    movementValue: 2,
    category: 'history',
    timeframe: 'all-time',
  },
  {
    rank: 5,
    nickname: 'Michael Brown',
    username: '@mbrown',
    avatarUrl: 'https://i.pravatar.cc/150?img=8',
    score: 87300,
    accuracy: 89,
    gamesPlayed: 345,
    movementType: 'down',
    movementValue: 1,
    category: 'sports',
    timeframe: 'all-time',
  },
  {
    rank: 6,
    nickname: 'quizmaster99',
    username: '@quizmaster99',
    avatarUrl: 'https://i.pravatar.cc/150?img=12',
    score: 84120,
    accuracy: 88,
    gamesPlayed: 312,
    movementType: 'up',
    movementValue: 3,
    category: 'technology',
    timeframe: 'all-time',
    isCurrentUser: true,
  },
  {
    rank: 7,
    nickname: 'Jessica Taylor',
    username: '@jtaylor',
    avatarUrl: 'https://i.pravatar.cc/150?img=9',
    score: 79500,
    accuracy: 86,
    gamesPlayed: 290,
    movementType: 'same',
    category: 'entertainment',
    timeframe: 'all-time',
  },
  {
    rank: 8,
    nickname: 'Daniel Martinez',
    username: '@danm',
    avatarUrl: 'https://i.pravatar.cc/150?img=11',
    score: 76400,
    accuracy: 85,
    gamesPlayed: 275,
    movementType: 'down',
    movementValue: 2,
    category: 'science',
    timeframe: 'all-time',
  },
];

export const GlobalLeaderboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('all-time');
  const [currentPage, setCurrentPage] = useState(1);

  // Filter players
  const filteredPlayers = useMemo(() => {
    return MOCK_LEADERBOARD_DATA.filter((p) => {
      const matchesSearch =
        p.nickname.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.username.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        categoryFilter === 'all' || p.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, categoryFilter]);

  const topThree = useMemo(() => {
    return [
      MOCK_LEADERBOARD_DATA.find((p) => p.rank === 1) || MOCK_LEADERBOARD_DATA[0],
      MOCK_LEADERBOARD_DATA.find((p) => p.rank === 2) || MOCK_LEADERBOARD_DATA[1],
      MOCK_LEADERBOARD_DATA.find((p) => p.rank === 3) || MOCK_LEADERBOARD_DATA[2],
    ];
  }, []);

  const currentUserData = useMemo(() => {
    return (
      MOCK_LEADERBOARD_DATA.find((p) => p.isCurrentUser || p.nickname === user?.nickname) ||
      MOCK_LEADERBOARD_DATA[5]
    );
  }, [user]);

  const handleViewProfile = (username: string) => {
    const cleanUsername = username.replace('@', '');
    navigate(`/profile/${cleanUsername}`);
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
            <span className="search-icon">🔍</span>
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
            onChange={(e) => setCategoryFilter(e.target.value)}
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
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
          >
            <option value="all-time">All Time</option>
            <option value="monthly">This Month</option>
            <option value="weekly">This Week</option>
            <option value="daily">Today</option>
          </select>
        </section>

        {/* PODIUM (TOP 3) */}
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

        {/* LEADERBOARD TABLE */}
        <section className="leaderboard-card">
          <div className="leaderboard-header">
            <div>Rank</div>
            <div>Player</div>
            <div>Score</div>
            <div>Accuracy</div>
            <div>Games</div>
            <div style={{ textAlign: 'right' }}>Profile</div>
          </div>

          <div className="leaderboard-rows">
            {filteredPlayers.map((player) => (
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

                <div>
                  <div className="stat-value">{player.gamesPlayed}</div>
                  <div className="stat-label">games</div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <button
                    className="view-profile"
                    onClick={() => handleViewProfile(player.username)}
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* YOUR POSITION */}
        <div className="your-position">
          <div className="your-position-left">
            <div className="your-position-icon">🏆</div>
            <div>
              <div className="your-position-title">Your Current Position</div>
              <div className="your-position-description">
                Top 2% worldwide • 3,180 points to reach Top 5
              </div>
            </div>
          </div>
          <div className="your-rank">Rank #{currentUserData.rank}</div>
        </div>

        {/* PAGINATION */}
        <div className="pagination">
          <button
            className={`page-button ${currentPage === 1 ? 'active' : ''}`}
            onClick={() => setCurrentPage(1)}
          >
            1
          </button>
          <button
            className={`page-button ${currentPage === 2 ? 'active' : ''}`}
            onClick={() => setCurrentPage(2)}
          >
            2
          </button>
          <button
            className={`page-button ${currentPage === 3 ? 'active' : ''}`}
            onClick={() => setCurrentPage(3)}
          >
            3
          </button>
        </div>
      </main>

      <Footer />
    </div>
  );
};
