import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { AppNotification } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { AnimatedBrandText } from '@/components/ui/AnimatedBrandText';
import logoImg from '@/assets/logo.png';
import notificationImg from '@/assets/notification.png';
import logoutImg from '@/assets/log_out.svg';

export const Navbar: React.FC = () => {
  const { user, logout, notifications, clearNotifications } = useAuth();
  const navigate = useNavigate();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        for (const ref of [profileMenuRef, notifRef, mobileMenuRef]) {
          if (ref.current?.querySelector('[data-navbar-panel]') && ref.current.contains(document.activeElement)) {
            ref.current.querySelector<HTMLButtonElement>('button')?.focus();
          }
        }
        setIsProfileMenuOpen(false);
        setIsNotifOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const getNotificationIcon = (notification: AppNotification) => {
    switch (notification.kind) {
      case 'achievement':
        return '🏆';
      case 'security':
        return '🔒';
      case 'success':
        return '✓';
      default:
        return '✦';
    }
  };

  const formatNotificationTime = (createdAt: string) => {
    const elapsedSeconds = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000));
    if (elapsedSeconds < 60) return 'Just now';
    if (elapsedSeconds < 3600) return `${Math.floor(elapsedSeconds / 60)}m ago`;
    if (elapsedSeconds < 86400) return `${Math.floor(elapsedSeconds / 3600)}h ago`;
    return `${Math.floor(elapsedSeconds / 86400)}d ago`;
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-[20px] max-[440px]:gap-[8px] mt-[12px] mb-[35px] px-[24px] py-[10px] min-h-[64px] rounded-[20px] bg-[#121216]/75 border border-white/10 backdrop-blur-[20px] shadow-[0_10px_30px_rgba(0,0,0,0.25)] relative z-40 max-[820px]:px-[14px]">
      
      <div className="flex items-center gap-[10px]">
        {/* MOBILE HAMBURGER MENU */}
        <div className="hidden max-[600px]:block" ref={mobileMenuRef}>
          <Button variant="icon" size="custom"
            className="p-[6px] text-white bg-transparent border-none cursor-pointer rounded-[8px] hover:bg-white/10 transition-colors flex"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle Navigation Menu"
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation-menu"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </Button>
          
          {isMobileMenuOpen && (
            <nav data-navbar-panel id="mobile-navigation-menu" aria-label="Main navigation" className="absolute top-[68px] left-[14px] right-[14px] bg-[#141414]/95 backdrop-blur-[20px] border border-white/10 rounded-[14px] p-[10px] shadow-[0_15px_40px_rgba(0,0,0,0.5)] z-50 flex flex-col gap-[6px]">
              <NavLink to="/home" className={({ isActive }) => `flex items-center px-[14px] py-[10px] rounded-[10px] text-[0.88rem] font-[750] no-underline transition-all duration-200 ${isActive ? 'bg-yellow text-[#111]' : 'text-white hover:bg-white/10'}`} onClick={() => setIsMobileMenuOpen(false)}>Home</NavLink>
              <NavLink to="/leaderboard" className={({ isActive }) => `flex items-center px-[14px] py-[10px] rounded-[10px] text-[0.88rem] font-[750] no-underline transition-all duration-200 ${isActive ? 'bg-yellow text-[#111]' : 'text-white hover:bg-white/10'}`} onClick={() => setIsMobileMenuOpen(false)}>Leaderboard</NavLink>
              <NavLink to={user ? `/profile/${user.nickname}` : '/login'} className={({ isActive }) => `flex items-center px-[14px] py-[10px] rounded-[10px] text-[0.88rem] font-[750] no-underline transition-all duration-200 ${isActive ? 'bg-yellow text-[#111]' : 'text-white hover:bg-white/10'}`} onClick={() => setIsMobileMenuOpen(false)}>Profile</NavLink>
            </nav>
          )}
        </div>

        {/* BRAND / GAME NAME */}
        <Link to="/home" aria-label="Aitquiz home" className="flex items-center m-0 gap-[12px] text-[1.35rem] font-black tracking-[-0.04em] text-white shrink-0 group no-underline">
          <img src={logoImg} alt="Aitquiz Logo" className="h-[42px] w-auto object-contain drop-shadow-[0_0_12px_rgba(250,204,21,0.35)] shrink-0 transition-transform group-hover:scale-[1.06]" />
          <AnimatedBrandText className="max-[440px]:hidden" />
        </Link>
      </div>

      {/* NAVIGATION LINKS: HOME | LEADERBOARD | PROFILE */}
      <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-[6px] p-[4px] rounded-[14px] bg-white/5 border border-white/10 max-[600px]:hidden max-[820px]:gap-[2px] max-[820px]:p-[2px]">
        <NavLink
          to="/home"
          className={({ isActive }) => `px-[18px] py-[8px] rounded-[10px] text-muted text-[0.84rem] font-[750] no-underline transition-all inline-flex items-center gap-[6px] whitespace-nowrap hover:text-white hover:bg-white/10 max-[820px]:px-[12px] max-[820px]:py-[7px] max-[820px]:text-[0.78rem] ${isActive ? '!text-[#111] !bg-yellow shadow-[0_4px_15px_rgba(250,204,21,0.3)]' : ''}`}
        >
          Home
        </NavLink>
        <NavLink
          to="/leaderboard"
          className={({ isActive }) => `px-[18px] py-[8px] rounded-[10px] text-muted text-[0.84rem] font-[750] no-underline transition-all inline-flex items-center gap-[6px] whitespace-nowrap hover:text-white hover:bg-white/10 max-[820px]:px-[12px] max-[820px]:py-[7px] max-[820px]:text-[0.78rem] ${isActive ? '!text-[#111] !bg-yellow shadow-[0_4px_15px_rgba(250,204,21,0.3)]' : ''}`}
        >
          Leaderboard
        </NavLink>
        <NavLink
          to={user ? `/profile/${user.nickname}` : '/login'}
          className={({ isActive }) => `px-[18px] py-[8px] rounded-[10px] text-muted text-[0.84rem] font-[750] no-underline transition-all inline-flex items-center gap-[6px] whitespace-nowrap hover:text-white hover:bg-white/10 max-[820px]:px-[12px] max-[820px]:py-[7px] max-[820px]:text-[0.78rem] ${isActive ? '!text-[#111] !bg-yellow shadow-[0_4px_15px_rgba(250,204,21,0.3)]' : ''}`}
        >
          Profile
        </NavLink>
      </nav>

      {/* ACTIONS: USER PROFILE PIC & DROPDOWN */}
      <div className="flex items-center gap-[14px] max-[600px]:gap-[6px] shrink-0">
        {user && (
          <>
            <div className="relative max-[600px]:static mr-[6px] max-[600px]:mr-0" ref={notifRef}>
              <Button variant="icon" size="custom"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                className="bg-transparent border-none text-white text-[1.2rem] cursor-pointer relative flex p-[4px] rounded-full hover:bg-white/10 transition-colors"
                aria-label={`Notifications${notifications.length ? ` (${notifications.length})` : ''}`}
                aria-expanded={isNotifOpen}
                aria-controls="notification-panel"
              >
                <img src={notificationImg} alt="Notifications" className="w-[22px] h-[22px] block" />
                {notifications && notifications.length > 0 && (
                  <span className="absolute top-[2px] right-[2px] w-[8px] h-[8px] bg-yellow rounded-full"></span>
                )}
              </Button>
              
              {isNotifOpen && (
                <div data-navbar-panel id="notification-panel" className="absolute top-[120%] right-0 bg-[#141414] border border-white/10 rounded-[14px] w-[320px] max-w-[calc(100vw-32px)] p-[12px] shadow-[0_10px_30px_rgba(0,0,0,0.5)] z-[100] max-[600px]:fixed max-[600px]:top-[74px] max-[600px]:left-[14px] max-[600px]:right-[14px] max-[600px]:w-auto max-[600px]:max-w-none max-[600px]:shadow-[0_20px_50px_rgba(0,0,0,0.8)] max-[600px]:bg-[#141414]/98 max-[600px]:backdrop-blur-[25px]">
                  <div className="flex justify-between items-center mb-[10px] border-b border-white/10 pb-[8px]">
                    <div>
                      <h4 className="text-[0.9rem] font-[850] text-white">Notifications</h4>
                      <span className="text-[0.7rem] text-muted block mt-[1px]">Room activity, results & account updates</span>
                    </div>
                    {notifications && notifications.length > 0 && (
                      <Button variant="unstyled" size="custom" onClick={clearNotifications} className="bg-transparent border-none text-muted text-[0.8rem] font-[750] cursor-pointer hover:text-white transition-colors shrink-0 ml-[8px]">Clear</Button>
                    )}
                  </div>
                  {notifications && notifications.length > 0 ? (
                    <ul className="list-none max-h-[260px] max-[600px]:max-h-[50vh] overflow-y-auto">
                      {notifications.map((notif) => (
                        <li key={notif.id} className="flex gap-[10px] py-[10px] border-b border-white/5 last:border-b-0 items-start">
                          <span className={`mt-[2px] flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full text-[0.75rem] ${notif.kind === 'achievement' ? 'bg-yellow/15' : notif.kind === 'security' ? 'bg-purple/20' : notif.kind === 'success' ? 'bg-green/15 text-green' : 'bg-white/10 text-yellow'}`} aria-hidden="true">
                            {getNotificationIcon(notif)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[0.82rem] leading-[1.35] text-white break-words">{notif.message}</p>
                            <time className="mt-[3px] block text-[0.68rem] text-muted" dateTime={notif.createdAt}>{formatNotificationTime(notif.createdAt)}</time>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="py-[16px] text-center">
                      <div className="text-[1.25rem] text-yellow" aria-hidden="true">✓</div>
                      <div className="mt-[5px] text-[0.85rem] font-[800] text-white">You’re all caught up</div>
                      <p className="mt-[4px] text-[0.72rem] leading-[1.4] text-muted">New room activity, match results, achievements, and security updates will appear here.</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative" ref={profileMenuRef}>
              <Button variant="unstyled" size="custom"
                className="flex items-center gap-[10px] border-none bg-transparent text-white cursor-pointer px-[8px] py-[4px] rounded-[12px] transition-colors duration-200 hover:bg-white/5"
                onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                aria-expanded={isProfileMenuOpen}
                aria-controls="profile-menu-panel"
                aria-label={`User profile menu for ${user.nickname}`}
              >
                <Avatar src={user.avatarUrl} name={user.nickname} size="md" />
                <div className="text-left max-[820px]:hidden">
                  <strong className="block text-[0.86rem] leading-[1.2]">{user.nickname}</strong>
                </div>
                <span className="text-muted text-[0.75rem]">▾</span>
              </Button>

              {isProfileMenuOpen && (
                <div data-navbar-panel id="profile-menu-panel" className="absolute top-[52px] right-0 w-[160px] p-[6px] rounded-[14px] border border-white/10 bg-[#141414]/95 backdrop-blur-[20px] shadow-[0_15px_40px_rgba(0,0,0,0.5)] z-50">
                  <Button variant="unstyled" size="custom" className="flex items-center gap-[10px] px-[14px] py-[10px] rounded-[10px] text-white text-[0.88rem] font-sans bg-transparent border-none w-full cursor-pointer text-left font-[750] transition-all duration-200 no-underline box-border hover:bg-[#ff3232]/10 hover:text-[#ff6b6b]" onClick={handleLogout}>
                    <img src={logoutImg} alt="Log Out" className="w-[16px] h-[16px]" /> Log Out
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
};
