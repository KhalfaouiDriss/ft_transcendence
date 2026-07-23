import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { useToast } from '@/components/ui/Toast';
import './ProfilePage.css';

interface ProfilePageProps {
  initialTab?: 'analytics' | 'settings';
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ initialTab = 'analytics' }) => {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'analytics' | 'settings'>(initialTab);

  // Form states for settings tab
  const [nickname, setNickname] = useState(user?.nickname || username || 'Aymane');
  const [email, setEmail] = useState(user?.email || 'aymane@example.com');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isTwoFactorActive, setIsTwoFactorActive] = useState(user?.isTwoFactorEnabled || false);
  const [isLoginNotifyActive, setIsLoginNotifyActive] = useState(true);

  const displayUser = {
    name: user?.firstName ? `${user.firstName} ${user.lastName}` : (username || 'Aymane'),
    username: `@${username || user?.nickname || 'aymane'}`,
    avatarUrl: user?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    globalRank: user?.globalRank || 124,
    totalPoints: '18.6K',
    gamesPlayed: 142,
    memberSince: '2025',
  };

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

  return (
    <div className="profile-page-wrapper">
      <BackgroundDecoration showVerticalWordTrains verticalOpacity={0.28} />

      <main className="app">
        {/* UNIFIED TOPBAR NAVIGATION */}
        <Navbar />

        {/* PROFILE HEADER BANNER */}
        <section className="profile-header">
          <div className="profile-main">
            <img
              src={displayUser.avatarUrl}
              alt={displayUser.name}
              className="large-avatar"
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
                  <span>Better is lower</span>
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
                  <span style={{ cursor: 'pointer' }}>View all</span>
                </div>

                <div className="recent-games">
                  <div className="game-row">
                    <div className="game-info">
                      <div>
                        <div className="game-name">Code Masters</div>
                        <div className="game-date">Today</div>
                      </div>
                    </div>
                    <div className="game-score">#2</div>
                  </div>

                  <div className="game-row">
                    <div className="game-info">
                      <div>
                        <div className="game-name">History Rush</div>
                        <div className="game-date">Yesterday</div>
                      </div>
                    </div>
                    <div className="game-score">#1</div>
                  </div>

                  <div className="game-row">
                    <div className="game-info">
                      <div>
                        <div className="game-name">Science Arena</div>
                        <div className="game-date">3 days ago</div>
                      </div>
                    </div>
                    <div className="game-score">#4</div>
                  </div>
                </div>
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
    </div>
  );
};
