import React, { useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Achievement } from '@/types';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { useToast } from '@/components/ui/Toast';
import firstBloodImg from '@/assets/first_blod.png';
import winnerBgImg from '@/assets/winner_bg.png';
import secondBgImg from '@/assets/second_bg.png';
import thirdBgImg from '@/assets/third_bg.png';
import accuracyImg from '@/assets/accuracy.png';
import speedImg from '@/assets/speed.png';
import { Modal } from '@/components/ui/Modal';
import './ProfilePage.css';

interface ProfilePageProps {
  initialTab?: 'analytics' | 'settings';
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ initialTab = 'analytics' }) => {
  const { username } = useParams<{ username: string }>();
  const { user, addNotification, updateUser } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'analytics' | 'settings'>(initialTab);

  // Form states for settings tab
  const [nickname, setNickname] = useState(user?.nickname || username || 'Aymane');
  const [email, setEmail] = useState(user?.email || 'aymane@example.com');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoginNotifyActive, setIsLoginNotifyActive] = useState(true);

  // Mock Achievements
  const [achievements, setAchievements] = useState<Achievement[]>([
    { id: '1', name: 'First Blood', description: 'Win your first game', icon: '', bgImage: firstBloodImg, unlockedAt: '2026-07-15' },
    { id: '3', name: 'Sharpshooter', description: 'Achieve 90%+ accuracy in 3 games', icon: '', bgImage: accuracyImg, unlockedAt: undefined },
    { id: '4', name: 'Speed Demon', description: 'Answer 5 questions under 3 seconds', icon: '', bgImage: speedImg, unlockedAt: undefined },
    { id: '5', name: 'Bronze Contender', description: 'Reach 3rd place in Global Leaderboard', icon: '', bgImage: thirdBgImg, unlockedAt: undefined },
    { id: '6', name: 'Silver Prodigy', description: 'Reach 2nd place in Global Leaderboard', icon: '', bgImage: secondBgImg, unlockedAt: undefined },
    { id: '7', name: 'Global Champion', description: 'Reach 1st place in Global Leaderboard', icon: '', bgImage: winnerBgImg, unlockedAt: undefined },
  ]);

  const handleSimulateUnlock = () => {
    const lockedAch = achievements.find(a => !a.unlockedAt);
    if (lockedAch) {
      setAchievements(prev => prev.map(a => a.id === lockedAch.id ? { ...a, unlockedAt: new Date().toISOString() } : a));
      showToast(`Achievement Unlocked: ${lockedAch.name} ${lockedAch.icon}`, 'success');
      if (addNotification) {
        addNotification(`Achievement Unlocked: ${lockedAch.name} ${lockedAch.icon}`);
      }
    } else {
      showToast('All achievements unlocked!', 'info');
    }
  };

  const [isTwoFactorActive, setIsTwoFactorActive] = useState(user?.isTwoFactorEnabled || false);

  const [selectedGame, setSelectedGame] = useState<any>(null);

  const displayUser = {
    name: user?.firstName ? `${user.firstName} ${user.lastName}` : (username || 'Aymane'),
    username: `@${username || user?.nickname || 'aymane'}`,
    avatarUrl: user?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    globalRank: user?.globalRank || 124,
    totalPoints: '18.6K',
    gamesPlayed: 142,
    memberSince: '2025',
  };

  const mockRecentGames = [
    {
      id: 'g1',
      name: 'Code Masters',
      date: 'Today',
      userRank: 2,
      opponents: [
        { name: 'Alex123', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=50&auto=format&fit=crop&q=80', rank: 1, score: 3200 },
        { name: displayUser?.name || 'Aymane', avatar: displayUser?.avatarUrl || '', rank: 2, score: 2850 },
        { name: 'DevGuru', avatar: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=50&auto=format&fit=crop&q=80', rank: 3, score: 2100 },
        { name: 'ReactFan', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=50&auto=format&fit=crop&q=80', rank: 4, score: 1500 }
      ]
    },
    {
      id: 'g2',
      name: 'History Rush',
      date: 'Yesterday',
      userRank: 1,
      opponents: [
        { name: displayUser?.name || 'Aymane', avatar: displayUser?.avatarUrl || '', rank: 1, score: 4500 },
        { name: 'TimeTraveler', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=50&auto=format&fit=crop&q=80', rank: 2, score: 4100 },
        { name: 'HistNerd', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=50&auto=format&fit=crop&q=80', rank: 3, score: 3800 }
      ]
    },
    {
      id: 'g3',
      name: 'Science Arena',
      date: '3 days ago',
      userRank: 4,
      opponents: [
        { name: 'Einstein2', avatar: 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?w=50&auto=format&fit=crop&q=80', rank: 1, score: 5000 },
        { name: 'QuantumGuy', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=50&auto=format&fit=crop&q=80', rank: 2, score: 4800 },
        { name: 'MarieC', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=50&auto=format&fit=crop&q=80', rank: 3, score: 4500 },
        { name: displayUser?.name || 'Aymane', avatar: displayUser?.avatarUrl || '', rank: 4, score: 4200 }
      ]
    }
  ];

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Account information updated successfully!', 'success');
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('Please enter your current password', 'warning');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match', 'error');
      return;
    }
    showToast('Password updated successfully!', 'success');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleToggle2FA = () => {
    const nextState = !isTwoFactorActive;
    setIsTwoFactorActive(nextState);
    if (nextState) {
      showToast('2FA setup initiated.', 'info');
    } else {
      showToast('2FA has been disabled.', 'warning');
    }
  };

  const handleDeleteAccount = () => {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your Aitquiz account?'
    );
    if (confirmed) {
      showToast('Account deletion request submitted.', 'error');
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size and type if needed
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result && typeof reader.result === 'string') {
          updateUser({ avatarUrl: reader.result });
          showToast('Profile picture updated!', 'success');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="profile-page-wrapper">
      <BackgroundDecoration showVerticalWordTrains verticalOpacity={0.28} />

      <main className="app">
        {/* UNIFIED TOPBAR NAVIGATION */}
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
                Aitquiz Member Since {displayUser.memberSince}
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
            {/* ROW 1: PLAYER PROGRESS CHART & RANK HISTORY */}
            <div className="dashboard-grid">
              {/* PLAYER PROGRESS SVG LINE CHART */}
              <div className="dashboard-card">
                <div className="card-title">
                  <h2>Player Progress</h2>
                  <span>Last 10 games</span>
                </div>

                <div className="chart-container">
                  <svg viewBox="0 0 700 300" preserveAspectRatio="none">
                    <line className="chart-grid-line" x1="0" y1="50" x2="700" y2="50" />
                    <line className="chart-grid-line" x1="0" y1="120" x2="700" y2="120" />
                    <line className="chart-grid-line" x1="0" y1="190" x2="700" y2="190" />
                    <line className="chart-grid-line" x1="0" y1="260" x2="700" y2="260" />

                    <path
                      className="chart-area"
                      d="
                        M 0 240
                        L 70 210
                        L 140 225
                        L 210 180
                        L 280 190
                        L 350 140
                        L 420 155
                        L 490 110
                        L 560 125
                        L 630 75
                        L 700 45
                        L 700 300
                        L 0 300
                        Z
                      "
                    />

                    <path
                      className="chart-line"
                      d="
                        M 0 240
                        L 70 210
                        L 140 225
                        L 210 180
                        L 280 190
                        L 350 140
                        L 420 155
                        L 490 110
                        L 560 125
                        L 630 75
                        L 700 45
                      "
                    />

                    <circle className="chart-point" cx="0" cy="240" r="6" />
                    <circle className="chart-point" cx="210" cy="180" r="6" />
                    <circle className="chart-point" cx="350" cy="140" r="6" />
                    <circle className="chart-point" cx="490" cy="110" r="6" />
                    <circle className="chart-point" cx="700" cy="45" r="6" />
                  </svg>
                </div>

                <div className="chart-labels">
                  <span>Game 1</span>
                  <span>Game 5</span>
                  <span>Game 10</span>
                </div>
              </div>

              {/* RANK HISTORY */}
              <div className="dashboard-card">
                <div className="card-title">
                  <h2>Rank History</h2>
                </div>

                <div className="rank-history">
                  <div className="rank-row">
                    <div className="rank-date">This week</div>
                    <div className="rank-progress">
                      <div style={{ width: '85%' }}></div>
                    </div>
                    <div className="rank-number">#124</div>
                  </div>

                  <div className="rank-row">
                    <div className="rank-date">Last week</div>
                    <div className="rank-progress">
                      <div style={{ width: '72%' }}></div>
                    </div>
                    <div className="rank-number">#136</div>
                  </div>

                  <div className="rank-row">
                    <div className="rank-date">1 month ago</div>
                    <div className="rank-progress">
                      <div style={{ width: '60%' }}></div>
                    </div>
                    <div className="rank-number">#178</div>
                  </div>

                  <div className="rank-row">
                    <div className="rank-date">3 months ago</div>
                    <div className="rank-progress">
                      <div style={{ width: '43%' }}></div>
                    </div>
                    <div className="rank-number">#302</div>
                  </div>
                </div>
              </div>
            </div>

            {/* ROW 2: 4 METRIC ANALYTICS CARDS */}
            <div className="analytics-grid">
              <div className="analytics-card">
                <div className="analytics-label">Average Speed</div>
                <div className="analytics-value">4.2s</div>
                <div className="analytics-change">↓ 0.8s this month</div>
              </div>

              <div className="analytics-card">
                <div className="analytics-label">Accuracy</div>
                <div className="analytics-value">78%</div>
                <div className="analytics-change">↑ 6% this month</div>
              </div>

              <div className="analytics-card">
                <div className="analytics-label">Best Streak</div>
                <div className="analytics-value">12</div>
                <div className="analytics-change">Personal best</div>
              </div>

              <div className="analytics-card">
                <div className="analytics-label">Win Rate</div>
                <div className="analytics-value">34%</div>
                <div className="analytics-change">↑ 4% this month</div>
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
                  <div>
                    <div className="category-header">
                      <div className="category-name">Development</div>
                      <div className="category-score">91%</div>
                    </div>
                    <div className="category-bar">
                      <div style={{ width: '91%' }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="category-header">
                      <div className="category-name">Science</div>
                      <div className="category-score">82%</div>
                    </div>
                    <div className="category-bar">
                      <div style={{ width: '82%' }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="category-header">
                      <div className="category-name">History</div>
                      <div className="category-score">74%</div>
                    </div>
                    <div className="category-bar">
                      <div style={{ width: '74%' }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="category-header">
                      <div className="category-name">Entertainment</div>
                      <div className="category-score">68%</div>
                    </div>
                    <div className="category-bar">
                      <div style={{ width: '68%' }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="category-header">
                      <div className="category-name">Sports</div>
                      <div className="category-score">55%</div>
                    </div>
                    <div className="category-bar">
                      <div style={{ width: '55%' }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RECENT GAMES */}
              <div className="dashboard-card">
                <div className="card-title">
                  <h2>Recent Games</h2>
                </div>

                <div className="recent-games">
                  {mockRecentGames.map(game => (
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
                </div>
              </div>
            </div>

            {/* ACHIEVEMENTS SECTION */}
            <div className="dashboard-card" style={{ marginTop: '20px' }}>
              <div className="card-title">
                <h2>Achievements</h2>
                <button className="simulate-btn" onClick={handleSimulateUnlock} style={{ padding: '6px 12px', fontSize: '12px', background: 'var(--yellow)', color: '#000', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Simulate Unlock
                </button>
              </div>
              <div className="achievements-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '15px', marginTop: '15px' }}>
                {achievements.map((ach) => (
                  <div key={ach.id} className={`achievement-card ${ach.unlockedAt ? 'unlocked' : 'locked'}`} style={{ background: ach.bgImage ? `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.8)), url(${ach.bgImage})` : 'var(--card-bg)', backgroundSize: 'cover', backgroundPosition: 'center', padding: '15px', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', border: ach.unlockedAt ? '1px solid var(--yellow)' : '1px solid transparent', opacity: ach.unlockedAt ? 1 : 0.5 }}>
                    {ach.icon && <div className="achievement-icon" style={{ fontSize: '2rem', marginBottom: '10px' }}>{ach.icon}</div>}
                    <div className="achievement-info" style={{ marginTop: ach.icon ? '0' : '30px' }}>
                      <div className="achievement-name" style={{ fontWeight: 'bold', marginBottom: '5px' }}>{ach.name}</div>
                      <div className="achievement-desc" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{ach.description}</div>
                    </div>
                  </div>
                ))}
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

                <div className="security-option">
                  <div>
                    <div className="security-title">OAuth Login</div>
                    <div className="security-description">
                      42 Intra account connected.
                    </div>
                  </div>
                  <span className="oauth-connected">Connected</span>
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
              {selectedGame.opponents.map((opp: any) => {
                const isUser = opp.name === displayUser?.name;
                return (
                  <div 
                    key={opp.name} 
                    className={`modal-opponent-row ${isUser ? 'is-current-user' : ''}`}
                  >
                    <div className="modal-opponent-info">
                      <img src={opp.avatar} alt={opp.name} className="modal-opponent-avatar" />
                      <div className="modal-opponent-name-group">
                        <span className="modal-opponent-name">{opp.name} {isUser ? '(You)' : ''}</span>
                      </div>
                    </div>
                    <div className="modal-opponent-score">
                      <span className="modal-opponent-rank">#{opp.rank}</span>
                      <span className="modal-opponent-pts">{opp.score.toLocaleString()} pts</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
