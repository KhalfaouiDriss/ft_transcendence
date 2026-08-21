import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="flex items-center justify-between gap-[20px] mt-[12px] mb-[35px] px-[24px] py-[10px] min-h-[64px] rounded-[20px] bg-[#121216]/75 border border-white/10 backdrop-blur-[20px] shadow-[0_10px_30px_rgba(0,0,0,0.25)] relative z-40 max-[820px]:px-[14px] max-[820px]:py-[10px]">
      
      <div className="flex items-center gap-[10px]">
        {/* MOBILE HAMBURGER MENU */}
        <div className="hidden max-[600px]:block" ref={mobileMenuRef}>
          <button 
            className="p-[6px] text-white bg-transparent border-none cursor-pointer rounded-[8px] hover:bg-white/10 transition-colors flex items-center justify-center"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle Menu"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          
          {isMobileMenuOpen && (
            <div className="absolute top-[68px] left-[14px] right-[14px] bg-[#141414]/95 backdrop-blur-[20px] border border-white/10 rounded-[14px] p-[10px] shadow-[0_15px_40px_rgba(0,0,0,0.5)] z-50 flex flex-col gap-[6px]">
              <NavLink to="/home" className={({ isActive }) => `flex items-center px-[14px] py-[10px] rounded-[10px] text-[0.88rem] font-[750] no-underline transition-all duration-200 ${isActive ? 'bg-yellow text-[#111]' : 'text-white hover:bg-white/10'}`} onClick={() => setIsMobileMenuOpen(false)}>Home</NavLink>
              <NavLink to="/leaderboard" className={({ isActive }) => `flex items-center px-[14px] py-[10px] rounded-[10px] text-[0.88rem] font-[750] no-underline transition-all duration-200 ${isActive ? 'bg-yellow text-[#111]' : 'text-white hover:bg-white/10'}`} onClick={() => setIsMobileMenuOpen(false)}>Leaderboard</NavLink>
              <NavLink to={user ? `/profile/${user.nickname}` : '/login'} className={({ isActive }) => `flex items-center px-[14px] py-[10px] rounded-[10px] text-[0.88rem] font-[750] no-underline transition-all duration-200 ${isActive ? 'bg-yellow text-[#111]' : 'text-white hover:bg-white/10'}`} onClick={() => setIsMobileMenuOpen(false)}>Profile</NavLink>
            </div>
          )}
        </div>

        {/* BRAND / GAME NAME */}
        <Link to="/home" className="flex items-center m-0 gap-[12px] text-[1.35rem] font-black tracking-[-0.04em] text-white shrink-0 group no-underline">
          <img src={logoImg} alt="Aitquiz Logo" className="h-[42px] w-auto object-contain drop-shadow-[0_0_12px_rgba(250,204,21,0.35)] shrink-0 transition-transform duration-250 ease-in-out group-hover:scale-[1.06]" />
          <AnimatedBrandText />
        </Link>
      </div>

      {/* NAVIGATION LINKS: HOME | LEADERBOARD | PROFILE */}
      <nav className="absolute left-1/2 -translate-x-1/2 flex items-center gap-[6px] p-[4px] rounded-[14px] bg-white/5 border border-white/10 max-[600px]:hidden max-[820px]:gap-[2px] max-[820px]:p-[2px]">
        <NavLink
          to="/home"
          className={({ isActive }) => `px-[18px] py-[8px] rounded-[10px] text-muted text-[0.84rem] font-[750] no-underline transition-all duration-250 inline-flex items-center gap-[6px] whitespace-nowrap hover:text-white hover:bg-white/10 max-[820px]:px-[12px] max-[820px]:py-[7px] max-[820px]:text-[0.78rem] ${isActive ? '!text-[#111] !bg-yellow shadow-[0_4px_15px_rgba(250,204,21,0.3)]' : ''}`}
        >
          Home
        </NavLink>
        <NavLink
          to="/leaderboard"
          className={({ isActive }) => `px-[18px] py-[8px] rounded-[10px] text-muted text-[0.84rem] font-[750] no-underline transition-all duration-250 inline-flex items-center gap-[6px] whitespace-nowrap hover:text-white hover:bg-white/10 max-[820px]:px-[12px] max-[820px]:py-[7px] max-[820px]:text-[0.78rem] ${isActive ? '!text-[#111] !bg-yellow shadow-[0_4px_15px_rgba(250,204,21,0.3)]' : ''}`}
        >
          Leaderboard
        </NavLink>
        <NavLink
          to={user ? `/profile/${user.nickname}` : '/login'}
          className={({ isActive }) => `px-[18px] py-[8px] rounded-[10px] text-muted text-[0.84rem] font-[750] no-underline transition-all duration-250 inline-flex items-center gap-[6px] whitespace-nowrap hover:text-white hover:bg-white/10 max-[820px]:px-[12px] max-[820px]:py-[7px] max-[820px]:text-[0.78rem] ${isActive ? '!text-[#111] !bg-yellow shadow-[0_4px_15px_rgba(250,204,21,0.3)]' : ''}`}
        >
          Profile
        </NavLink>
      </nav>

      {/* ACTIONS: USER PROFILE PIC & DROPDOWN */}
      <div className="flex items-center gap-[14px] shrink-0">
        {user && (
          <>
            <div className="relative mr-[15px]" ref={notifRef}>
              <button
                onClick={() => setIsNotifOpen((prev) => !prev)}
                className="bg-transparent border-none text-white text-[1.2rem] cursor-pointer relative flex items-center justify-center p-[4px] rounded-full hover:bg-white/10 transition-colors"
              >
                <img src={notificationImg} alt="Notifications" className="w-[22px] h-[22px] block" />
                {notifications && notifications.length > 0 && (
                  <span className="absolute -top-[5px] -right-[5px] bg-yellow text-[#000] text-[0.6rem] font-bold rounded-full px-[5px] py-[2px]">
                    {notifications.length}
                  </span>
                )}
              </button>
              
              {isNotifOpen && (
                <div className="absolute top-[120%] right-0 bg-[#141414] border border-white/10 rounded-[8px] w-[280px] p-[10px] shadow-[0_10px_30px_rgba(0,0,0,0.5)] z-[100]">
                  <div className="flex justify-between items-center mb-[10px] border-b border-white/10 pb-[5px]">
                    <h4 className="m-0 text-[0.9rem] text-white">Notifications</h4>
                    {notifications && notifications.length > 0 && (
                      <button onClick={clearNotifications} className="bg-transparent border-none text-muted text-[0.8rem] cursor-pointer hover:text-white transition-colors">Clear</button>
                    )}
                  </div>
                  {notifications && notifications.length > 0 ? (
                    <ul className="list-none m-0 p-0 max-h-[200px] overflow-y-auto">
                      {notifications.map((notif, idx) => (
                        <li key={idx} className="py-[8px] border-b border-white/5 text-[0.85rem] text-muted">
                          {notif}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="py-[10px] text-center text-[0.85rem] text-muted">No new notifications</div>
                  )}
                </div>
              )}
            </div>

            <div className="relative" ref={profileMenuRef}>
              <button
                className="flex items-center gap-[10px] border-none bg-transparent text-white cursor-pointer px-[8px] py-[4px] rounded-[12px] transition-colors duration-200 hover:bg-white/5"
                onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                aria-expanded={isProfileMenuOpen}
              >
                <Avatar src={user.avatarUrl} name={user.nickname} size="md" />
                <div className="text-left max-[820px]:hidden">
                  <strong className="block text-[0.86rem] leading-[1.2]">{user.nickname}</strong>
                </div>
                <span className="text-muted text-[0.75rem]">▾</span>
              </button>

              {isProfileMenuOpen && (
                <div className="absolute top-[52px] right-0 w-[160px] p-[6px] rounded-[14px] border border-white/10 bg-[#141414]/95 backdrop-blur-[20px] shadow-[0_15px_40px_rgba(0,0,0,0.5)] z-50">
                  <button className="flex items-center gap-[10px] px-[14px] py-[10px] rounded-[10px] text-white text-[0.88rem] font-sans bg-transparent border-none w-full cursor-pointer text-left font-[750] transition-all duration-200 no-underline box-border hover:bg-[#ff3232]/10 hover:text-[#ff6b6b]" onClick={handleLogout}>
                    <img src={logoutImg} alt="Log Out" className="w-[16px] h-[16px]" /> Log Out
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
};
