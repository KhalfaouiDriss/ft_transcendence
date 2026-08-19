import React, { useState, useRef, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Achievement, PlayerStats, MatchHistory } from '@/types';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { UserService } from '@/services/user.service';
import { stompService } from '@/services/stomp.service';
import firstBloodImg from '@/assets/first_blod.png';
import winnerBgImg from '@/assets/winner_bg.png';
import secondBgImg from '@/assets/second_bg.png';
import thirdBgImg from '@/assets/third_bg.png';
import accuracyImg from '@/assets/accuracy.png';
import speedImg from '@/assets/speed.png';
import './ProfilePage.css';
import { EnableTwoFactorModal } from '@/components/profile/EnableTwoFactorModal';
import { DisableTwoFactorModal } from '@/components/profile/DisableTwoFactorModal';
import { getApiErrorMessage } from '@/services/api';

interface ProfilePageProps {
  initialTab?: 'analytics' | 'settings';
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ initialTab = 'analytics' }) => {
  const { username } = useParams<{ username: string }>();
  const { user, updateUser, logout, enable2FA, disable2FA } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'analytics' | 'settings'>(initialTab);

  // Form states for settings tab
  const [nickname, setNickname] = useState(user?.nickname || username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoginNotifyActive, setIsLoginNotifyActive] = useState(true);
  const [isTwoFactorActive, setIsTwoFactorActive] = useState(user?.is2faEnabled ?? false);
  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false);
  const [isDisable2FAModalOpen, setIsDisable2FAModalOpen] = useState(false);
  const [selectedGame, setSelectedGame] = useState<MatchHistory | null>(null);

  // Real Backend Data States
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [matches, setMatches] = useState<MatchHistory[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAllMatchesModalOpen, setIsAllMatchesModalOpen] = useState(false);

  // Keep form fields synced if user context updates
  useEffect(() => {
    if (user) {
      setNickname(user.nickname || '');
      setEmail(user.email || '');
      setIsTwoFactorActive(Boolean(user.is2faEnabled));
    }
  }, [user]);

  // Fetch real User Profile Statistics, Matches, and Achievements from Backend with Real-time Auto-Refresh
  useEffect(() => {
    const targetUserId = user?.id;
    if (!targetUserId) {
      setIsLoading(false);
      return;
    }

    const fetchAllProfileData = () => {
      setIsLoading(true);
      Promise.allSettled([
        UserService.getUserStats(targetUserId),
        UserService.getUserMatches(targetUserId),
        UserService.getUserAchievements(targetUserId),
      ]).then(([statsRes, matchesRes, achRes]) => {
        if (statsRes.status === 'fulfilled') setStats(statsRes.value);
        if (matchesRes.status === 'fulfilled') setMatches(matchesRes.value);
        if (achRes.status === 'fulfilled') setAchievements(achRes.value);
        setIsLoading(false);
      });
    };

    fetchAllProfileData();

    // Auto-refresh when user refocuses tab
    window.addEventListener('focus', fetchAllProfileData);

    // Auto-refresh in real time when a global game/room update event is received over STOMP
    const token = localStorage.getItem('access_token') || localStorage.getItem('token') || 'cookie_auth';
    if (token) {
      stompService.connect(token);
    }
    const unsubStomp = stompService.subscribeToPublicRooms(() => {
      fetchAllProfileData();
    });

    return () => {
      window.removeEventListener('focus', fetchAllProfileData);
      unsubStomp();
    };
  }, [user?.id]);

  const displayUser = {
    name: user?.firstName ? `${user.firstName} ${user.lastName}` : (user?.nickname || username || 'Player'),
    username: `@${user?.nickname || username || 'player'}`,
    avatarUrl: user?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    globalRank: stats?.globalRank ?? user?.globalRank ?? 0,
    totalPoints: (stats?.totalScore ?? user?.score ?? 0).toLocaleString(),
    gamesPlayed: stats?.totalRooms ?? 0,
    winRate: stats?.winRate ? `${Math.round(stats.winRate)}%` : '0%',
    accuracy: stats?.accuracy ? `${Math.round(stats.accuracy)}%` : '0%',
    averageSpeed: stats?.averageSpeed ? `${stats.averageSpeed.toFixed(1)}s` : '0.0s',
    bestStreak: stats?.bestStreak ?? 0,
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updatedUser = await UserService.updateMe({ nickname, email });
      updateUser(updatedUser);
      showToast('Account information updated successfully!', 'success');
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to update profile'), 'error');
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword.trim()) {
      showToast('Please enter your current password', 'warning');
      return;
    }

    if (!newPassword.trim()) {
      showToast('Please enter a new password', 'warning');
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      showToast('New password must be between 8 and 128 characters', 'error');
      return;
    }

    if (newPassword === currentPassword) {
      showToast('New password cannot be the same as current password.', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match', 'error');
      return;
    }

    try {
      await UserService.changePassword({ currentPassword, newPassword });
      showToast('Password updated successfully.', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to update password'), 'error');
    }
  };

  const handleToggle2FA = async () => {
    if (!isTwoFactorActive) {
      setIs2FAModalOpen(true);
    } else {
      setIsDisable2FAModalOpen(true);
    }
  };

  const handleConfirmDisable2FA = async (code: string) => {
    try {
      await disable2FA(code); 
      setIsTwoFactorActive(false);
      setIsDisable2FAModalOpen(false);
      showToast('Two-Factor Authentication disabled.', 'success');
    } catch (e: any) {
      showToast(e.message || 'Failed to disable 2FA. Incorrect code.', 'error');
    }
  };

  const handleVerify2FA = async (code: string) => {
    try {
      await enable2FA(code);
      setIsTwoFactorActive(true);
      setIs2FAModalOpen(false);
      showToast('Two-Factor Authentication enabled successfully!', 'success');
    } catch (e: any) {
      showToast(e.message || 'Failed to verify code', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your Aitquiz account?'
    );
    if (confirmed) {
      try {
        await UserService.deleteMe();
        showToast('Account deleted successfully.', 'info');
        await logout();
        navigate('/login');
      } catch (e: unknown) {
        showToast(getApiErrorMessage(e, 'Failed to delete account'), 'error');
      }
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = async () => {
        if (reader.result && typeof reader.result === 'string') {
          try {
            const updatedUser = await UserService.updateMe({ avatarUrl: reader.result });
            updateUser(updatedUser);
            showToast('Profile picture updated!', 'success');
          } catch (err: any) {
            updateUser({ avatarUrl: reader.result });
            showToast('Avatar preview updated!', 'success');
          }
        }
      };
      reader.readAsDataURL(file);
    }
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
    <div className="profile-page-wrapper">
      <BackgroundDecoration showVerticalWordTrains verticalOpacity={0.28} />

      <main className="app">
        <Navbar />

        {/* PROFILE HEADER BANNER */}
        <section className="profile-header">
          <div className="profile-main">
            <div className="profile-avatar-wrapper" onClick={() => fileInputRef.current?.click()}>
              <img
                src={displayUser.avatarUrl}
                alt={displayUser.name}
                className="large-avatar clickable-avatar"
              />
              <div className="avatar-overlay">
                <span>Change</span>
              </div>
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              accept="image/*"
              onChange={handleAvatarChange} 
            />
            <div>
              <div className="profile-name">{displayUser.name}</div>
              <div className="profile-username">{displayUser.username}</div>
              <div className="profile-member">
                Aitquiz Arena Player
              </div>
            </div>
          </div>

          <div className="profile-summary">
            <div className="summary-item">
              <div className="summary-value">#{displayUser.globalRank}</div>
              <div className="summary-label">Global Rank</div>
            </div>

            <div className="summary-item">
              <div className="summary-value">{displayUser.totalPoints}</div>
              <div className="summary-label">Total Points</div>
            </div>

            <div className="summary-item">
              <div className="summary-value">{displayUser.gamesPlayed}</div>
              <div className="summary-label">Games Played</div>
            </div>
          </div>
        </section>

        {/* DASHBOARD TABS */}
        <div className="dashboard-tabs">
          <button
            className={`tab-button ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            Analytics
          </button>
          <button
            className={`tab-button ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            Settings
          </button>
        </div>

        {/* ANALYTICS SECTION */}
        {activeTab === 'analytics' && (
          <section id="analytics" className="analytics-section">
            {/* ROW 1: PLAYER PROGRESS */}
            <div style={{ width: '100%', marginBottom: '20px' }}>
              {/* PLAYER PROGRESS SVG LINE CHART */}
              <div className="dashboard-card">
                <div className="card-title">
                  <h2>Player Progress</h2>
                  <span>Score History</span>
                </div>

                <div className="chart-container" style={{ width: '100%', height: '300px' }}>
                  {(() => {
                    const displayHistory = (stats?.scoreHistory || []).slice(-5);
                    if (displayHistory.length === 0) {
                      return (
                        <div className="empty-history-text" style={{ padding: '20px', color: 'var(--text-secondary)', textAlign: 'center', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          No score history recorded yet. Play games to track progress!
                        </div>
                      );
                    }
                    return (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={displayHistory} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--yellow)" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="var(--yellow)" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.1)" />
                          <XAxis dataKey="gameName" stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)'}} />
                          <YAxis stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)'}} />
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

                <div className="chart-labels">
                  <span>Recent Games</span>
                  <span>Current Rank: #{displayUser.globalRank}</span>
                </div>
              </div>


            </div>

            {/* ROW 2: 4 METRIC ANALYTICS CARDS */}
            <div className="analytics-grid">
              <div className="analytics-card">
                <div className="analytics-label">Average Speed</div>
                <div className="analytics-value">{displayUser.averageSpeed}</div>
                <div className="analytics-change">Response time</div>
              </div>

              <div className="analytics-card">
                <div className="analytics-label">Accuracy</div>
                <div className="analytics-value">{displayUser.accuracy}</div>
                <div className="analytics-change">Correct answers</div>
              </div>

              <div className="analytics-card">
                <div className="analytics-label">Best Streak</div>
                <div className="analytics-value">{displayUser.bestStreak}</div>
                <div className="analytics-change">Consecutive correct</div>
              </div>

              <div className="analytics-card">
                <div className="analytics-label">Win Rate</div>
                <div className="analytics-value">{displayUser.winRate}</div>
                <div className="analytics-change">Victory ratio</div>
              </div>
            </div>

            {/* ROW 3: CATEGORY PERFORMANCE & RECENT GAMES */}
            <div className="dashboard-grid" style={{ marginTop: '20px' }}>
              {/* CATEGORY PERFORMANCE */}
              <div className="dashboard-card">
                <div className="card-title">
                  <h2>Category Performance</h2>
                  <span>Accuracy</span>
                </div>

                <div className="category-list">
                  {stats?.categoryStats && stats.categoryStats.length > 0 ? (
                    stats.categoryStats.map((cat, idx) => {
                      const perc = Math.round(cat.accuracy ?? cat.winRate ?? 0);
                      return (
                        <div key={idx}>
                          <div className="category-header">
                            <div className="category-name">{cat.category}</div>
                            <div className="category-score">{perc}%</div>
                          </div>
                          <div className="category-bar">
                            <div style={{ width: `${perc}%` }}></div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div style={{ padding: '20px', color: 'var(--text-secondary)' }}>
                      No category stats available yet.
                    </div>
                  )}
                </div>
              </div>

              {/* RECENT GAMES */}
              <div className="dashboard-card">
                <div className="card-title">
                  <h2>Recent Games</h2>
                </div>

                <div className="recent-games">
                  {matches && matches.length > 0 ? (
                    <>
                      {matches.slice(0, 4).map((game) => (
                        <div 
                          key={game.id} 
                          className="game-row clickable-row"
                          style={{ background: 'rgba(255, 255, 255, 0.04)', borderRadius: '12px', marginBottom: '8px' }}
                          onClick={() => setSelectedGame(game)}
                        >
                          <div className="game-info">
                            <div>
                              <div className="game-name">{game.name}</div>
                              <div className="game-date">{game.date}</div>
                            </div>
                          </div>
                          <div className="game-score">#{game.userRank}</div>
                        </div>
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
                      No recent matches played yet.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ACHIEVEMENTS SECTION */}
            <div className="dashboard-card" style={{ marginTop: '20px' }}>
              <div className="card-title">
                <h2>Achievements</h2>
              </div>
              <div className="achievements-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '15px', marginTop: '15px' }}>
                {achievements && achievements.length > 0 ? (
                  achievements.map((ach) => {
                    const bg = getAchievementBg(ach);
                    return (
                      <div key={ach.id} className={`achievement-card ${ach.unlockedAt ? 'unlocked' : 'locked'}`} style={{ background: bg ? `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.8)), url(${bg})` : 'var(--card-bg)', backgroundSize: 'cover', backgroundPosition: 'center', padding: '15px', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', border: ach.unlockedAt ? '1px solid var(--yellow)' : '1px solid transparent', opacity: ach.unlockedAt ? 1 : 0.5 }}>
                        {ach.icon && <div className="achievement-icon" style={{ fontSize: '2rem', marginBottom: '10px' }}>{ach.icon}</div>}
                        <div className="achievement-info" style={{ marginTop: ach.icon ? '0' : '30px' }}>
                          <div className="achievement-name" style={{ fontWeight: 'bold', marginBottom: '5px' }}>{ach.name}</div>
                          <div className="achievement-desc" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{ach.description}</div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: '20px', color: 'var(--text-secondary)', gridColumn: '1 / -1' }}>
                    No achievements unlocked yet. Keep playing to earn badges!
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* SETTINGS SECTION */}
        {activeTab === 'settings' && (
          <section id="settings" className="settings-section active">
            <div className="settings-grid">
              {/* ACCOUNT INFORMATION */}
              <div className="settings-card">
                <h2>Account Information</h2>
                <p className="settings-card-description">
                  Update the information associated with your Aitquiz account.
                </p>

                <form onSubmit={handleSaveAccount}>
                  <div className="form-group">
                    <label className="form-label">Nickname</label>
                    <input
                      className="form-input"
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input
                      className="form-input"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <button className="save-button" type="submit">
                    Save Changes
                  </button>
                </form>
              </div>

              {/* CHANGE PASSWORD */}
              <div className="settings-card">
                <h2>Change Password</h2>
                <p className="settings-card-description">
                  Use a strong password that you do not use on other websites.
                </p>

                <form onSubmit={handleUpdatePassword}>
                  <div className="form-group">
                    <label className="form-label">Current Password</label>
                    <input
                      className="form-input"
                      type="password"
                      placeholder="Current password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input
                      className="form-input"
                      type="password"
                      placeholder="New password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Confirm New Password</label>
                    <input
                      className="form-input"
                      type="password"
                      placeholder="Confirm password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>

                  <button className="save-button" type="submit">
                    Update Password
                  </button>
                </form>
              </div>

              {/* SECURITY OPTIONS */}
              <div className="settings-card">
                <h2>Security</h2>
                <p className="settings-card-description">
                  Protect your account with additional security features.
                </p>

                <div className="security-option">
                  <div>
                    <div className="security-title">Two-Factor Authentication</div>
                    <div className="security-description">
                      Add another layer of security to your account.
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`toggle ${isTwoFactorActive ? 'active' : ''}`}
                    onClick={handleToggle2FA}
                  />
                </div>

                <div className="security-option">
                  <div>
                    <div className="security-title">Login Notifications</div>
                    <div className="security-description">
                      Get notified when a new login occurs.
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`toggle ${isLoginNotifyActive ? 'active' : ''}`}
                    onClick={() => setIsLoginNotifyActive((prev) => !prev)}
                  />
                </div>
              </div>

              {/* ACCOUNT DANGER ZONE */}
              <div className="settings-card">
                <h2>Account Management</h2>
                <p className="settings-card-description">
                  Manage your account data and account deletion.
                </p>

                <div className="danger-zone">
                  <h2>Delete Account</h2>
                  <p>
                    Deleting your account is permanent. Your profile, statistics, ranking
                    history, and personal data will be permanently removed.
                  </p>
                  <button
                    type="button"
                    className="delete-button"
                    onClick={handleDeleteAccount}
                  >
                    Delete My Account
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />

      <Modal 
        isOpen={!!selectedGame} 
        onClose={() => setSelectedGame(null)} 
        title={selectedGame ? `Match Results: ${selectedGame.name}` : ''}
        maxWidth="520px"
      >
        {selectedGame && (
          <div className="game-opponents-modal">
            <div className="opponents-match-date">Played {selectedGame.date}</div>
            <div className="opponents-list-container">
              {selectedGame.opponents && selectedGame.opponents.map((opp) => {
                const isUser = opp.name === displayUser.name;
                return (
                  <div 
                    key={opp.name} 
                    className={`modal-opponent-row ${isUser ? 'is-current-user' : ''}`}
                  >
                    <div className="modal-opponent-info">
                      <img src={opp.avatar || displayUser.avatarUrl} alt={opp.name} className="modal-opponent-avatar" />
                      <div className="modal-opponent-name-group">
                        <span className="modal-opponent-name">{opp.name} {isUser ? '(You)' : ''}</span>
                      </div>
                    </div>
                    <div className="modal-opponent-score">
                      <span className="modal-opponent-rank">#{opp.rank}</span>
                      <span className="modal-opponent-pts">{(opp.score || 0).toLocaleString()} pts</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>

      <EnableTwoFactorModal
        isOpen={is2FAModalOpen}
        onClose={() => setIs2FAModalOpen(false)}
        onVerify={handleVerify2FA}
      />

      <DisableTwoFactorModal
        isOpen={isDisable2FAModalOpen}
        onClose={() => setIsDisable2FAModalOpen(false)}
        onConfirm={handleConfirmDisable2FA}
      />

      {/* All Matches Modal */}
      <Modal
        isOpen={isAllMatchesModalOpen}
        onClose={() => setIsAllMatchesModalOpen(false)}
        title="All Recent Games"
      >
        <div style={{ maxHeight: '60vh', overflowY: 'auto', paddingRight: '10px' }}>
          {matches.map((game) => (
            <div 
              key={game.id} 
              className="game-row clickable-row"
              style={{ background: 'rgba(255, 255, 255, 0.04)', borderRadius: '12px', marginBottom: '8px' }}
              onClick={() => {
                setIsAllMatchesModalOpen(false);
                setSelectedGame(game);
              }}
            >
              <div className="game-info">
                <div>
                  <div className="game-name">{game.name}</div>
                  <div className="game-date">{game.date}</div>
                </div>
              </div>
              <div className="game-score">#{game.userRank}</div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
};
