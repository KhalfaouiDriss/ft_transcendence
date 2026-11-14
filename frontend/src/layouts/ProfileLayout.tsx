import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { PlayerStats } from '@/types';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { AvatarSelectModal } from '@/components/profile/AvatarSelectModal';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { UserService } from '@/services/user.service';
import { stompService } from '@/services/stomp.service';
import { getApiErrorMessage } from '@/services/api';

interface ProfileLayoutContext {
  stats: PlayerStats | null;
  isLoadingStats: boolean;
  statsError: boolean;
  displayName: string;
}

export const useProfileLayout = () => useOutletContext<ProfileLayoutContext>();

const truncate = (value?: string | null, max = 10) => !value ? '' : value.length > max ? `${value.substring(0, max)}...` : value;
const tabClassName = ({ isActive }: { isActive: boolean }) =>
  `px-[20px] py-[12px] rounded-[10px] border border-border text-[0.8rem] font-[850] cursor-pointer transition-all duration-200 no-underline hover:border-yellow hover:text-white focus-visible:ring-2 focus-visible:ring-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] focus-visible:outline-none ${isActive ? 'border-yellow bg-yellow text-[#111] shadow-[0_4px_15px_rgba(250,204,21,0.25)]' : 'bg-white/5 text-muted'}`;

export const ProfileLayout: React.FC = () => {
  const { user, updateUser } = useAuth();
  const { username } = useParams<{ username: string }>();
  const { showToast } = useToast();
  const is42User = Boolean(user?.oauthProvider);
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  useEffect(() => {
    const userId = user?.id;
    if (!userId) { setIsLoadingStats(false); return; }
    let cancelled = false;
    let requestId = 0;
    setStats(null);
    setIsLoadingStats(true);
    setStatsError(false);
    const refreshStats = () => {
      const currentRequest = ++requestId;
      UserService.getUserStats(userId)
        .then(data => {
          if (cancelled || currentRequest !== requestId) return;
          setStats(data);
          setStatsError(false);
        })
        .catch(() => { if (!cancelled && currentRequest === requestId) setStatsError(true); })
        .finally(() => { if (!cancelled && currentRequest === requestId) setIsLoadingStats(false); });
    };
    refreshStats();
    window.addEventListener('focus', refreshStats);
    stompService.connect();
    const unsubscribe = stompService.subscribeToPublicRooms(refreshStats);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', refreshStats);
      unsubscribe();
    };
  }, [user?.id]);

  const displayUser = {
    name: user?.firstName ? `${truncate(user.firstName)} ${truncate(user.lastName)}`.trim() : truncate(user?.nickname || username) || 'Player',
    username: `@${user?.nickname || username || 'player'}`,
    avatarUrl: user?.avatarUrl,
    globalRank: isLoadingStats ? '—' : stats?.globalRank ?? user?.globalRank ?? '—',
    totalPoints: isLoadingStats ? '—' : (stats?.totalScore ?? user?.score)?.toLocaleString() ?? '—',
    gamesPlayed: isLoadingStats || !stats ? '—' : stats.totalRooms ?? 0,
  };

  const handleSelectAvatar = async (avatarUrl: string) => {
    setAvatarError('');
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
      setAvatarError(getApiErrorMessage(e, 'Failed to update profile picture'));
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden">
      <BackgroundDecoration />
      <div className="w-full max-w-[1400px] mx-auto pt-[25px] pb-[70px] px-[35px] max-[600px]:px-[16px] max-[600px]:pt-[20px] max-[600px]:pb-[50px]">
        <Navbar />
        <main id="main-content" tabIndex={-1}>
        <h1 className="sr-only">Player profile</h1>
        {/* PROFILE HEADER BANNER */}
        <Card as="section" variant="plain" hoverable={false} className="flex items-center justify-between gap-[30px] p-[30px] mb-[25px] rounded-[24px] bg-[linear-gradient(135deg,rgba(250,204,21,0.09),rgba(139,92,246,0.08))] backdrop-blur-[20px] max-[900px]:flex-col max-[900px]:items-start">
          <div className="flex items-center gap-[22px] max-[600px]:flex-col max-[600px]:items-start">
            <div className="relative">
              <Button variant="unstyled" size="custom"
                className={`block relative w-[105px] h-[105px] rounded-full overflow-hidden border-[3px] transition-all duration-300 ${
                  is42User
                    ? 'border-yellow/70 cursor-not-allowed select-none shadow-[0_0_20px_rgba(250,204,21,0.12)]'
                    : 'border-yellow cursor-pointer shadow-[0_0_35px_rgba(250,204,21,0.2)] group'
                }`}
                onClick={() => {
                  if (is42User) {
                    showToast('Profile picture is managed by 42 Intra and cannot be changed.', 'info');
                    return;
                  }
                  setAvatarError('');
                  setIsAvatarModalOpen(true);
                }}
                title={is42User ? 'Profile picture is managed by 42 Intra' : 'Click to change profile picture'}
                aria-label={is42User ? 'Profile picture (managed by 42 Intra)' : 'Change profile picture'}
                disabled={is42User}
              >
                <Avatar size="full" borderClassName=""
                  src={displayUser.avatarUrl}
                  name={user?.nickname || displayUser.name}
                  imageClassName={`transition-transform duration-300 ${
                    !is42User ? 'group-hover:scale-110' : ''
                  }`}
                />
                {!is42User && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <span className="text-white text-[0.8rem] font-bold uppercase">Change</span>
                  </div>
                )}
              </Button>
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
                  <Badge variant="yellow" size="xs" shape="pill" uppercase={false} className="!gap-[5px] shadow-[0_0_10px_rgba(250,204,21,0.15)]">
                    <span aria-hidden="true" className="leading-none">🔒</span>
                    42 Intra
                  </Badge>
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
        </Card>

        <nav aria-label="Profile navigation" className="flex gap-[10px] mb-[25px]">
          <NavLink to={`/profile/${user?.nickname || username || 'me'}`} end className={tabClassName}>Analytics</NavLink>
          <NavLink to="/settings" end className={tabClassName}>Settings</NavLink>
        </nav>

        <Outlet context={{ stats, isLoadingStats, statsError, displayName: displayUser.name } satisfies ProfileLayoutContext} />
      </main>
      </div>
      <Footer />

      {!is42User && (
        <AvatarSelectModal
          isOpen={isAvatarModalOpen}
          onClose={() => setIsAvatarModalOpen(false)}
          currentAvatarUrl={displayUser.avatarUrl}
          onSelectAvatar={handleSelectAvatar}
          isLoading={isUpdatingAvatar}
          error={avatarError}
        />
      )}
    </div>
  );
};
