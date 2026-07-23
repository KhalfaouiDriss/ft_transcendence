import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Avatar } from '@/components/ui/Avatar';
import logoImg from '@/assets/logo.png';
import './Navbar.css';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="topbar">
      {/* BRAND / GAME NAME */}
      <Link to="/home" className="brand" style={{ textDecoration: 'none' }}>
        <img src={logoImg} alt="Aitquiz Logo" className="brand-logo-img" />
        <span>Aitquiz</span>
      </Link>

      {/* NAVIGATION LINKS: HOME | LEADERBOARD | PROFILE */}
      <nav className="main-nav">
        <NavLink
          to="/home"
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          🔥 Home
        </NavLink>
        <NavLink
          to="/leaderboard"
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          🏆 Leaderboard
        </NavLink>
        <NavLink
          to={user ? `/profile/${user.nickname}` : '/login'}
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          👤 Profile
        </NavLink>
      </nav>

      {/* ACTIONS: USER PROFILE PIC & DROPDOWN */}
      <div className="topbar-actions">
        {user && (
          <div className="profile-container" ref={menuRef}>
            <button
              className="profile-button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-expanded={isMenuOpen}
            >
              <Avatar src={user.avatarUrl} name={user.nickname} size="md" />
              <div className="profile-info">
                <strong>{user.nickname}</strong>
                <span>Rank #{user.globalRank}</span>
              </div>
              <span className="profile-arrow">▾</span>
            </button>

            {isMenuOpen && (
              <div className="profile-menu active">
                <button className="menu-item logout" onClick={handleLogout}>
                  🚪 Log Out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
