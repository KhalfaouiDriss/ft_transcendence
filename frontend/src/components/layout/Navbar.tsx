import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Avatar } from '@/components/ui/Avatar';
import { AnimatedBrandText } from '@/components/ui/AnimatedBrandText';
import logoImg from '@/assets/logo.png';
import notificationImg from '@/assets/notification.png';
import logoutImg from '@/assets/log_out.svg';
import './Navbar.css';

export const Navbar: React.FC = () => {
  const { user, logout, notifications, clearNotifications } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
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
    <header className="topbar">
      {/* BRAND / GAME NAME */}
      <Link to="/home" className="brand" style={{ textDecoration: 'none' }}>
        <img src={logoImg} alt="Aitquiz Logo" className="brand-logo-img" />
        <AnimatedBrandText />
      </Link>

      {/* NAVIGATION LINKS: HOME | LEADERBOARD | PROFILE */}
      <nav className="main-nav">
        <NavLink
          to="/home"
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          Home
        </NavLink>
        <NavLink
          to="/leaderboard"
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          Leaderboard
        </NavLink>
        <NavLink
          to={user ? `/profile/${user.nickname}` : '/login'}
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          Profile
        </NavLink>
      </nav>

      {/* ACTIONS: USER PROFILE PIC & DROPDOWN */}
      <div className="topbar-actions">
        {user && (
          <>
            <div className="notif-container" ref={notifRef} style={{ position: 'relative', marginRight: '15px' }}>
              <button
                className="notif-button"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text)', fontSize: '1.2rem', cursor: 'pointer', position: 'relative' }}
              >
                <img src={notificationImg} alt="Notifications" style={{ width: '22px', height: '22px', display: 'block' }} />
                {notifications && notifications.length > 0 && (
                  <span style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'var(--yellow)', color: '#000', fontSize: '0.6rem', fontWeight: 'bold', borderRadius: '50%', padding: '2px 5px' }}>
                    {notifications.length}
                  </span>
                )}
              </button>
              
              {isNotifOpen && (
                <div className="notif-menu" style={{ position: 'absolute', top: '120%', right: 0, background: 'var(--dark-card)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', width: '280px', padding: '10px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', zIndex: 100 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '5px' }}>
                    <h4 style={{ margin: 0, fontSize: '0.9rem' }}>Notifications</h4>
                    {notifications && notifications.length > 0 && (
                      <button onClick={clearNotifications} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.8rem', cursor: 'pointer' }}>Clear</button>
                    )}
                  </div>
                  {notifications && notifications.length > 0 ? (
                    <ul style={{ listStyle: 'none', margin: 0, padding: 0, maxHeight: '200px', overflowY: 'auto' }}>
                      {notifications.map((notif, idx) => (
                        <li key={idx} style={{ padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
                          {notif}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div style={{ padding: '10px 0', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>No new notifications</div>
                  )}
                </div>
              )}
            </div>

            <div className="profile-container" ref={menuRef}>
            <button
              className="profile-button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-expanded={isMenuOpen}
            >
              <Avatar src={user.avatarUrl} name={user.nickname} size="md" />
              <div className="profile-info">
                <strong>{user.nickname}</strong>
              </div>
              <span className="profile-arrow">▾</span>
            </button>

            {isMenuOpen && (
              <div className="profile-menu active">
                {/* Mobile Navigation Links */}
                <div className="mobile-nav-links">
                  <Link to="/home" className="menu-item" onClick={() => setIsMenuOpen(false)}>
                    Home
                  </Link>
                  <Link to="/leaderboard" className="menu-item" onClick={() => setIsMenuOpen(false)}>
                    Leaderboard
                  </Link>
                  <Link to={user ? `/profile/${user.nickname}` : '/login'} className="menu-item" onClick={() => setIsMenuOpen(false)}>
                    Profile
                  </Link>
                  <div className="menu-divider"></div>
                </div>

                <button className="menu-item logout" onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img src={logoutImg} alt="Log Out" style={{ width: '16px', height: '16px' }} /> Log Out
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
