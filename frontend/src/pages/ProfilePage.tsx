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
import { EnableTwoFactorModal } from '@/components/profile/EnableTwoFactorModal';
import { DisableTwoFactorModal } from '@/components/profile/DisableTwoFactorModal';
import { DeleteAccountModal } from '@/components/profile/DeleteAccountModal';
import { AvatarSelectModal } from '@/components/profile/AvatarSelectModal';
import { getApiErrorMessage } from '@/services/api';

interface ProfilePageProps {
  initialTab?: 'analytics' | 'settings';
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ initialTab = 'analytics' }) => {
  const { username } = useParams<{ username: string }>();
  const { user, updateUser, logout, enable2FA, disable2FA, addNotification } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const is42User = Boolean(user?.oauthProvider);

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
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);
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
        if (achRes.status === 'fulfilled') {
          setAchievements(achRes.value);
          achRes.value
            .filter((achievement) => Boolean(achievement.unlockedAt))
            .forEach((achievement) => {
              addNotification(`Achievement unlocked: ${achievement.name}.`, 'achievement', `achievement-${achievement.id}`);
            });
        }
        setIsLoading(false);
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
      window.removeEventListener('focus', fetchAllProfileData);
      unsubStomp();
    };
  }, [user?.id, addNotification]);

  const displayUser = {
    name: user?.firstName ? `${user.firstName} ${user.lastName}` : (user?.nickname || username || 'Player'),
    username: `@${user?.nickname || username || 'player'}`,
    avatarUrl: user?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id || 'default'}`,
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
    if (is42User) {
      showToast('42 Intra accounts cannot change nickname or email.', 'warning');
      return;
    }
    try {
      const updatedUser = await UserService.updateMe({ nickname, email });
      updateUser(updatedUser);
      showToast('Account information updated successfully!', 'success');
      addNotification('Your account information was updated.', 'security');
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to update profile'), 'error');
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (is42User) {
      showToast('42 Intra accounts cannot change password on Aitquiz.', 'warning');
      return;
    }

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
      addNotification('Your password was changed successfully.', 'security');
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
      addNotification('Two-factor authentication was disabled.', 'security');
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
      addNotification('Two-factor authentication is now enabled on your account.', 'security');
    } catch (e: any) {
      showToast(e.message || 'Failed to verify code', 'error');
    }
  };

  const handleOpenDeleteModal = () => {
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDeleteAccount = async () => {
    try {
      setIsDeletingAccount(true);
      // Disconnect active WebSocket subscriptions before the backend session is invalidated
      stompService.disconnect();
      await UserService.deleteMe();
      showToast('Account deleted successfully.', 'info');
      await logout();
      navigate('/login');
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to delete account'), 'error');
    } finally {
      setIsDeletingAccount(false);
      setIsDeleteModalOpen(false);
    }
  };

  const handleSelectAvatar = async (avatarUrl: string) => {
    if (is42User) {
      showToast('Profile picture is managed by 42 Intra and cannot be changed.', 'warning');
      setIsAvatarModalOpen(false);
      return;
    }
    try {
      setIsUpdatingAvatar(true);
      const updatedUser = await UserService.updateMe({ avatarUrl });
      updateUser(updatedUser);
      showToast('Profile picture updated successfully!', 'success');
      setIsAvatarModalOpen(false);
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to update profile picture'), 'error');
    } finally {
      setIsUpdatingAvatar(false);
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
    <div className="min-h-screen w-full relative overflow-x-hidden">
      <BackgroundDecoration showVerticalWordTrains verticalOpacity={0.28} />

      <main id="main-content" tabIndex={-1} className="w-full max-w-[1400px] mx-auto pt-[25px] pb-[70px] px-[35px] max-[600px]:px-[16px] max-[600px]:pt-[20px] max-[600px]:pb-[50px] outline-none">
        <Navbar />

        {/* PROFILE HEADER BANNER */}
        <section className="flex items-center justify-between gap-[30px] p-[30px] mb-[25px] rounded-[24px] border border-border bg-[linear-gradient(135deg,rgba(250,204,21,0.09),rgba(139,92,246,0.08))] backdrop-blur-[20px] max-[900px]:flex-col max-[900px]:items-start">
          <div className="flex items-center gap-[22px] max-[600px]:flex-col max-[600px]:items-start">
            <div className="relative">
              <div
                className={`relative w-[105px] h-[105px] rounded-full overflow-hidden border-[3px] transition-all duration-300 ${
                  is42User
                    ? 'border-yellow/70 cursor-not-allowed select-none shadow-[0_0_20px_rgba(250,204,21,0.12)]'
                    : 'border-yellow cursor-pointer shadow-[0_0_35px_rgba(250,204,21,0.2)] group'
                }`}
                onClick={() => {
                  if (is42User) {
                    showToast('Profile picture is managed by 42 Intra and cannot be changed.', 'info');
                    return;
                  }
                  setIsAvatarModalOpen(true);
                }}
                title={is42User ? 'Profile picture is managed by 42 Intra' : 'Click to change profile picture'}
                aria-label={is42User ? 'Profile picture (managed by 42 Intra)' : 'Change profile picture'}
                role={is42User ? 'img' : 'button'}
                tabIndex={is42User ? -1 : 0}
                onKeyDown={(e) => {
                  if (!is42User && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    setIsAvatarModalOpen(true);
                  }
                }}
              >
                <img
                  src={displayUser.avatarUrl}
                  alt={displayUser.name}
                  className={`w-full h-full object-cover transition-transform duration-300 ${
                    !is42User ? 'group-hover:scale-110' : ''
                  }`}
                />
                {!is42User && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <span className="text-white text-[0.8rem] font-bold uppercase">Change</span>
                  </div>
                )}
              </div>
              {is42User && (
                <div
                  className="absolute bottom-0 right-0 w-[28px] h-[28px] rounded-full bg-[#18181b] border-[2px] border-yellow text-yellow flex items-center justify-center text-[0.72rem] shadow-lg pointer-events-none select-none"
                  title="Profile picture locked by 42 Intra"
                  aria-hidden="true"
                >
                  🔒
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-[10px] flex-wrap">
                <div className="text-[1.8rem] font-[950] tracking-[-0.05em] text-white">{displayUser.name}</div>
                {is42User && (
                  <span className="inline-flex items-center gap-[5px] px-[8px] py-[2px] rounded-full text-[0.65rem] font-[800] bg-yellow/15 text-yellow border border-yellow/30 shadow-[0_0_10px_rgba(250,204,21,0.15)]">
                    <span className="text-[0.65rem] leading-none">🔒</span>
                    42 Intra
                  </span>
                )}
              </div>
              <div className="mt-[5px] text-muted text-[0.85rem]">{displayUser.username}</div>
              <div className="mt-[14px] text-yellow text-[0.7rem] font-[900] uppercase tracking-[0.08em]">
                Aitquiz Arena Player
              </div>
            </div>
          </div>

          <div className="flex gap-[35px] max-[900px]:w-full max-[900px]:justify-between">
            <div className="text-center">
              <div className="text-yellow text-[1.5rem] font-[950]">#{displayUser.globalRank}</div>
              <div className="mt-[4px] text-muted text-[0.7rem]">Global Rank</div>
            </div>

            <div className="text-center">
              <div className="text-yellow text-[1.5rem] font-[950]">{displayUser.totalPoints}</div>
              <div className="mt-[4px] text-muted text-[0.7rem]">Total Points</div>
            </div>

            <div className="text-center">
              <div className="text-yellow text-[1.5rem] font-[950]">{displayUser.gamesPlayed}</div>
              <div className="mt-[4px] text-muted text-[0.7rem]">Games Played</div>
            </div>
          </div>
        </section>

        {/* DASHBOARD TABS */}
        <div className="flex gap-[10px] mb-[25px]">
          <button
            className={`px-[20px] py-[12px] rounded-[10px] border border-border text-[0.8rem] font-[850] cursor-pointer transition-all duration-200 hover:border-yellow hover:text-white ${activeTab === 'analytics' ? 'border-yellow bg-yellow text-[#111] shadow-[0_4px_15px_rgba(250,204,21,0.25)]' : 'bg-white/5 text-muted'}`}
            onClick={() => setActiveTab('analytics')}
          >
            Analytics
          </button>
          <button
            className={`px-[20px] py-[12px] rounded-[10px] border border-border text-[0.8rem] font-[850] cursor-pointer transition-all duration-200 hover:border-yellow hover:text-white ${activeTab === 'settings' ? 'border-yellow bg-yellow text-[#111] shadow-[0_4px_15px_rgba(250,204,21,0.25)]' : 'bg-white/5 text-muted'}`}
            onClick={() => setActiveTab('settings')}
          >
            Settings
          </button>
        </div>

        {/* ANALYTICS SECTION */}
        {activeTab === 'analytics' && (
          <section id="analytics">
            {/* ROW 1: PLAYER PROGRESS */}
            <div style={{ width: '100%', marginBottom: '20px' }}>
              {/* PLAYER PROGRESS SVG LINE CHART */}
              <div className="p-[24px] rounded-[20px] border border-border bg-white/5 backdrop-blur-[15px] flex flex-col">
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
                          No score history recorded yet. Play games to track progress!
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

                <div className="flex justify-between mt-[10px] text-muted text-[0.65rem]">
                  <span>Recent Games</span>
                  <span>Current Rank: #{displayUser.globalRank}</span>
                </div>
              </div>


            </div>

            {/* ROW 2: 4 METRIC ANALYTICS CARDS */}
            <div className="grid grid-cols-4 gap-[15px] mt-[20px] max-[900px]:grid-cols-2 max-[600px]:grid-cols-1">
              <div className="p-[20px] rounded-[17px] border border-border bg-white/5 backdrop-blur-[15px]">
                <div className="text-muted text-[0.7rem]">Average Speed</div>
                <div className="mt-[7px] text-yellow text-[1.6rem] font-[950]">{displayUser.averageSpeed}</div>
                <div className="mt-[5px] text-green text-[0.7rem] font-[800]">Response time</div>
              </div>

              <div className="p-[20px] rounded-[17px] border border-border bg-white/5 backdrop-blur-[15px]">
                <div className="text-muted text-[0.7rem]">Accuracy</div>
                <div className="mt-[7px] text-yellow text-[1.6rem] font-[950]">{displayUser.accuracy}</div>
                <div className="mt-[5px] text-green text-[0.7rem] font-[800]">Correct answers</div>
              </div>

              <div className="p-[20px] rounded-[17px] border border-border bg-white/5 backdrop-blur-[15px]">
                <div className="text-muted text-[0.7rem]">Best Streak</div>
                <div className="mt-[7px] text-yellow text-[1.6rem] font-[950]">{displayUser.bestStreak}</div>
                <div className="mt-[5px] text-green text-[0.7rem] font-[800]">Consecutive correct</div>
              </div>

              <div className="p-[20px] rounded-[17px] border border-border bg-white/5 backdrop-blur-[15px]">
                <div className="text-muted text-[0.7rem]">Win Rate</div>
                <div className="mt-[7px] text-yellow text-[1.6rem] font-[950]">{displayUser.winRate}</div>
                <div className="mt-[5px] text-green text-[0.7rem] font-[800]">Victory ratio</div>
              </div>
            </div>

            {/* ROW 3: CATEGORY PERFORMANCE & RECENT GAMES */}
            <div className="grid grid-cols-[1.4fr_1fr] gap-[20px] max-[900px]:grid-cols-1" style={{ marginTop: '20px' }}>
              {/* CATEGORY PERFORMANCE */}
              <div className="p-[24px] rounded-[20px] border border-border bg-white/5 backdrop-blur-[15px] flex flex-col">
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
                          <div className="h-[8px] overflow-hidden rounded-[10px] bg-white/10">
                            <div className="h-full rounded-[10px] bg-[linear-gradient(90deg,var(--yellow),var(--purple))]" style={{ width: `${perc}%` }}></div>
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
              <div className="p-[24px] rounded-[20px] border border-border bg-white/5 backdrop-blur-[15px] flex flex-col">
                <div className="flex items-center justify-between mb-[20px]">
                  <h2 className="text-[1rem] tracking-[-0.03em] text-white font-[850]">Recent Games</h2>
                </div>

                <div className="flex flex-col gap-[10px] flex-1 justify-evenly">
                  {matches && matches.length > 0 ? (
                    <>
                      {matches.slice(0, 4).map((game) => (
                        <div 
                          key={game.id} 
                          className="flex items-center justify-between p-[14px] rounded-[12px] bg-white/5 cursor-pointer"
                          onClick={() => setSelectedGame(game)}
                        >
                          <div className="flex items-center gap-[12px]">
                            <div>
                              <div className="text-[0.8rem] font-[800] text-white">{game.name}</div>
                              <div className="mt-[3px] text-muted text-[0.65rem]">{game.date}</div>
                            </div>
                          </div>
                          <div className="text-yellow text-[0.85rem] font-[900]">#{game.userRank}</div>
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
            <div className="p-[24px] rounded-[20px] border border-border bg-white/5 backdrop-blur-[15px] flex flex-col" style={{ marginTop: '20px' }}>
              <div className="flex items-center justify-between mb-[20px]">
                <h2 className="text-[1rem] tracking-[-0.03em] text-white font-[850]">Achievements</h2>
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
          <section id="settings" className="block">
            <div className="grid grid-cols-2 gap-[20px] max-[900px]:grid-cols-1">
              {/* ACCOUNT INFORMATION */}
              <div className="p-[25px] rounded-[20px] border border-border bg-white/5 backdrop-blur-[15px]">
                <div className="flex items-center justify-between gap-[10px] mb-[5px]">
                  <h2 className="text-[1rem] text-white font-[850]">Account Information</h2>
                  {is42User && (
                    <span className="inline-flex items-center gap-[6px] px-[10px] py-[3px] rounded-full text-[0.68rem] font-[800] bg-yellow/10 text-yellow border border-yellow/25 shadow-[0_0_12px_rgba(250,204,21,0.12)]">
                      <span className="w-[6px] h-[6px] rounded-full bg-yellow animate-pulse" />
                      42 Intra Linked
                    </span>
                  )}
                </div>
                <p className="mb-[20px] text-muted text-[0.75rem] leading-[1.5]">
                  {is42User
                    ? 'Your account is authenticated via 42 Intra. Nickname, email, and avatar modifications are locked.'
                    : 'Update the information associated with your Aitquiz account.'}
                </p>

                {is42User && (
                  <div className="mb-[18px] p-[12px_14px] rounded-[12px] border border-yellow/20 bg-yellow/5 flex items-start gap-[10px]">
                    <span className="text-[0.95rem] leading-none shrink-0 mt-[2px]">🔒</span>
                    <div className="text-[0.72rem] text-muted leading-[1.45]">
                      <strong className="text-white font-[750]">Managed upstream by 42 School:</strong> Nickname, email, and profile avatar are bound to your intra account to preserve tournament identity and ranking records.
                    </div>
                  </div>
                )}

                <form onSubmit={handleSaveAccount}>
                  <div className="mb-[17px]">
                    <div className="flex items-center justify-between mb-[7px]">
                      <label className="text-muted text-[0.72rem] font-[750]">Nickname</label>
                      {is42User && (
                        <span className="text-[0.65rem] text-muted/80 font-[600]">
                          Locked by 42 Intra
                        </span>
                      )}
                    </div>
                    <input
                      className={`w-full p-[13px_14px] outline-none rounded-[10px] border text-[0.78rem] transition-colors duration-200 ${
                        is42User
                          ? 'border-white/10 bg-black/40 text-muted/80 cursor-not-allowed select-none'
                          : 'border-border bg-black/25 text-text focus:border-yellow'
                      }`}
                      type="text"
                      maxLength={10}
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      disabled={is42User}
                      title={is42User ? 'Nickname cannot be changed for 42 Intra accounts' : undefined}
                    />
                  </div>

                  <div className="mb-[17px]">
                    <div className="flex items-center justify-between mb-[7px]">
                      <label className="text-muted text-[0.72rem] font-[750]">Email Address</label>
                      {is42User && (
                        <span className="text-[0.65rem] text-muted/80 font-[600]">
                          Locked by 42 Intra
                        </span>
                      )}
                    </div>
                    <input
                      className={`w-full p-[13px_14px] outline-none rounded-[10px] border text-[0.78rem] transition-colors duration-200 ${
                        is42User
                          ? 'border-white/10 bg-black/40 text-muted/80 cursor-not-allowed select-none'
                          : 'border-border bg-black/25 text-text focus:border-yellow'
                      }`}
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={is42User}
                      title={is42User ? 'Email cannot be changed for 42 Intra accounts' : undefined}
                    />
                  </div>

                  <button
                    className={`p-[12px_20px] rounded-[10px] border-none text-[0.8rem] font-[900] transition-colors duration-200 ${
                      is42User
                        ? 'bg-white/10 text-muted/60 cursor-not-allowed border border-white/5 opacity-60'
                        : 'bg-yellow text-[#111] cursor-pointer hover:bg-[#fde047]'
                    }`}
                    type="submit"
                    disabled={is42User}
                  >
                    {is42User ? 'Profile Locked by 42 Intra' : 'Save Changes'}
                  </button>
                </form>
              </div>

              {/* CHANGE PASSWORD */}
              <div className="p-[25px] rounded-[20px] border border-border bg-white/5 backdrop-blur-[15px]">
                <div className="flex items-center justify-between gap-[10px] mb-[5px]">
                  <h2 className="text-[1rem] text-white font-[850]">Change Password</h2>
                  {is42User && (
                    <span className="inline-flex items-center gap-[5px] px-[10px] py-[3px] rounded-full text-[0.68rem] font-[800] bg-yellow/10 text-yellow border border-yellow/25">
                      OAuth 2.0
                    </span>
                  )}
                </div>
                <p className="mb-[20px] text-muted text-[0.75rem] leading-[1.5]">
                  {is42User
                    ? 'Password management is disabled because your account authenticates through 42 Intra.'
                    : 'Use a strong password that you do not use on other websites.'}
                </p>

                {is42User ? (
                  <div className="flex flex-col gap-[16px]">
                    <div className="p-[16px] rounded-[14px] border border-yellow/25 bg-gradient-to-br from-yellow/10 via-yellow/5 to-transparent flex flex-col gap-[10px]">
                      <div className="flex items-center gap-[10px]">
                        <div className="w-[34px] h-[34px] rounded-[10px] bg-yellow/15 border border-yellow/30 flex items-center justify-center text-yellow text-[1rem]">
                          🛡️
                        </div>
                        <div>
                          <div className="text-[0.82rem] font-[850] text-white">42 Single Sign-On Active</div>
                          <div className="text-[0.68rem] text-yellow/90 font-[700]">No local Aitquiz password required</div>
                        </div>
                      </div>
                      <p className="text-muted text-[0.72rem] leading-[1.5] m-0">
                        You are authenticated via <strong className="text-white">42 Intra OAuth</strong>. Your login credentials are protected by 42 School. No password is stored on this platform.
                      </p>
                      <div className="pt-[2px]">
                        <a
                          href="https://profile.intra.42.fr"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-[6px] text-yellow hover:text-white text-[0.74rem] font-[800] transition-colors duration-200 no-underline group"
                        >
                          Manage 42 credentials at profile.intra.42.fr
                          <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                        </a>
                      </div>
                    </div>

                    <div className="space-y-[14px] opacity-40 select-none pointer-events-none">
                      <div>
                        <label className="block mb-[7px] text-muted text-[0.72rem] font-[750]">Current Password</label>
                        <input
                          className="w-full p-[13px_14px] rounded-[10px] border border-white/10 bg-black/40 text-muted text-[0.78rem]"
                          type="password"
                          value="••••••••••••"
                          disabled
                          readOnly
                        />
                      </div>
                      <div>
                        <label className="block mb-[7px] text-muted text-[0.72rem] font-[750]">New Password</label>
                        <input
                          className="w-full p-[13px_14px] rounded-[10px] border border-white/10 bg-black/40 text-muted text-[0.78rem]"
                          type="password"
                          value="••••••••••••"
                          disabled
                          readOnly
                        />
                      </div>
                    </div>

                    <button
                      className="p-[12px_20px] rounded-[10px] border border-white/10 bg-white/5 text-muted/60 text-[0.8rem] font-[900] cursor-not-allowed opacity-50"
                      type="button"
                      disabled
                    >
                      Password Disabled for 42 Intra
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleUpdatePassword}>
                    <div className="mb-[17px]">
                      <label className="block mb-[7px] text-muted text-[0.72rem] font-[750]">Current Password</label>
                      <input
                        className="w-full p-[13px_14px] outline-none rounded-[10px] border border-border bg-black/25 text-text text-[0.78rem] transition-colors duration-200 focus:border-yellow"
                        type="password"
                        placeholder="Current password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                      />
                    </div>

                    <div className="mb-[17px]">
                      <label className="block mb-[7px] text-muted text-[0.72rem] font-[750]">New Password</label>
                      <input
                        className="w-full p-[13px_14px] outline-none rounded-[10px] border border-border bg-black/25 text-text text-[0.78rem] transition-colors duration-200 focus:border-yellow"
                        type="password"
                        placeholder="New password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>

                    <div className="mb-[17px]">
                      <label className="block mb-[7px] text-muted text-[0.72rem] font-[750]">Confirm New Password</label>
                      <input
                        className="w-full p-[13px_14px] outline-none rounded-[10px] border border-border bg-black/25 text-text text-[0.78rem] transition-colors duration-200 focus:border-yellow"
                        type="password"
                        placeholder="Confirm password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>

                    <button className="p-[12px_20px] rounded-[10px] border-none bg-yellow text-[#111] text-[0.8rem] font-[900] cursor-pointer transition-colors duration-200 hover:bg-[#fde047]" type="submit">
                      Update Password
                    </button>
                  </form>
                )}
              </div>

              {/* SECURITY OPTIONS */}
              <div className="p-[25px] rounded-[20px] border border-border bg-white/5 backdrop-blur-[15px]">
                <h2 className="mb-[5px] text-[1rem] text-white font-[850]">Security</h2>
                <p className="mb-[22px] text-muted text-[0.75rem] leading-[1.5]">
                  Protect your account with additional security features.
                </p>

                <div className="flex items-center justify-between gap-[15px] py-[16px] border-b border-border last:border-b-0">
                  <div>
                    <div className="text-[0.82rem] font-[850] text-white">Two-Factor Authentication</div>
                    <div className="mt-[4px] text-muted text-[0.7rem]">
                      Add another layer of security to your account.
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`relative w-[44px] h-[24px] rounded-[20px] border-none cursor-pointer transition-colors duration-300 ${isTwoFactorActive ? 'bg-yellow' : 'bg-white/15'}`}
                    onClick={handleToggle2FA}
                  >
                    <span className={`absolute top-[4px] w-[16px] h-[16px] rounded-full transition-all duration-300 ${isTwoFactorActive ? 'left-[24px] bg-[#111]' : 'left-[4px] bg-white'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-[15px] py-[16px] border-b border-border last:border-b-0">
                  <div>
                    <div className="text-[0.82rem] font-[850] text-white">Login Notifications</div>
                    <div className="mt-[4px] text-muted text-[0.7rem]">
                      Get notified when a new login occurs.
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`relative w-[44px] h-[24px] rounded-[20px] border-none cursor-pointer transition-colors duration-300 ${isLoginNotifyActive ? 'bg-yellow' : 'bg-white/15'}`}
                    onClick={() => setIsLoginNotifyActive((prev) => !prev)}
                  >
                    <span className={`absolute top-[4px] w-[16px] h-[16px] rounded-full transition-all duration-300 ${isLoginNotifyActive ? 'left-[24px] bg-[#111]' : 'left-[4px] bg-white'}`} />
                  </button>
                </div>
              </div>

              {/* ACCOUNT DANGER ZONE */}
              <div className="p-[25px] rounded-[20px] border border-border bg-white/5 backdrop-blur-[15px]">
                <h2 className="mb-[5px] text-[1rem] text-white font-[850]">Account Management</h2>
                <p className="mb-[22px] text-muted text-[0.75rem] leading-[1.5]">
                  Manage your account data and account deletion.
                </p>

                <div className="mt-[20px] p-[22px] rounded-[18px] border border-red-500/30 bg-red-500/5">
                  <h2 className="text-red-500 text-[0.95rem] mb-0">Delete Account</h2>
                  <p className="mt-[7px] text-muted text-[0.72rem] leading-[1.5] mb-0">
                    Deleting your account is permanent. Your profile, statistics, ranking
                    history, and personal data will be permanently removed.
                  </p>
                  <button
                    type="button"
                    className="mt-[15px] p-[11px_16px] rounded-[9px] border border-red-500 bg-transparent text-red-500 text-[0.75rem] font-[900] cursor-pointer transition-colors duration-200 hover:bg-red-500 hover:text-white"
                    onClick={handleOpenDeleteModal}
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
                      <img src={opp.avatar || displayUser.avatarUrl} alt={opp.name} className={`w-[40px] h-[40px] rounded-full object-cover border-[2px] ${isUser ? 'border-yellow' : 'border-white/15'}`} />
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

      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDeleteAccount}
        isLoading={isDeletingAccount}
      />

      {!is42User && (
        <AvatarSelectModal
          isOpen={isAvatarModalOpen}
          onClose={() => setIsAvatarModalOpen(false)}
          currentAvatarUrl={displayUser.avatarUrl}
          onSelectAvatar={handleSelectAvatar}
          isLoading={isUpdatingAvatar}
        />
      )}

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
              className="flex items-center justify-between p-[14px] rounded-[12px] bg-white/5 cursor-pointer mb-[8px]"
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
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
};