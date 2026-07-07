import React, { useState } from 'react';
import './home.css';
import CreateRoomModal from './CreateRoomModal.jsx';
import UploadPdfModal from './UploadPdfModal.jsx';
import WaitingRoomModal from './WaitingRoomModal.jsx';

// --- Sub-Components ---

const TrophyIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 21h8" />
    <path d="M12 17v4" />
    <path d="M7 4h10v3a5 5 0 0 1-10 0V4Z" />
    <path d="M7 6H5a2 2 0 0 0 2 2" />
    <path d="M17 6h2a2 2 0 0 1-2 2" />
  </svg>
);

const UserIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21a8 8 0 0 0-16 0" />
    <circle cx="12" cy="8" r="4" />
  </svg>
);

const SettingsIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m4.93 19.07 1.41-1.41" />
    <path d="m17.66 6.34 1.41-1.41" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const LogoutIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

const GlobeIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3c2.5 2.7 4 6.1 4 9s-1.5 6.3-4 9c-2.5-2.7-4-6.1-4-9s1.5-6.3 4-9Z" />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
);

const FileUpIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z" />
    <path d="M14 2v5h5" />
    <path d="M12 18V10" />
    <path d="m9 13 3-3 3 3" />
  </svg>
);

const KeyIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="7.5" cy="15.5" r="3.5" />
    <path d="M10.5 15.5H22v-3h-2v-2h-2v2h-3.5" />
  </svg>
);

const UsersIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const ClockIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const roomIcons = {
  js: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 4h10l-1 12H8L7 4Z" />
      <path d="M9 8h6" />
      <path d="M9 11h6" />
      <path d="M9 18c0 1.7-1.3 3-3 3" />
      <path d="M15 18c0 1.7 1.3 3 3 3" />
    </svg>
  ),
  brain: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5a3 3 0 0 1 6 0v1a2 2 0 0 1 2 2v1a3 3 0 0 1 0 6v1a2 2 0 0 1-2 2v1a3 3 0 0 1-6 0v-1a2 2 0 0 1-2-2v-1a3 3 0 0 1 0-6V8a2 2 0 0 1 2-2V5Z" />
      <path d="M9 8h.01" />
      <path d="M15 8h.01" />
      <path d="M9 12h.01" />
      <path d="M15 12h.01" />
      <path d="M10 16c1 .7 3 .7 4 0" />
    </svg>
  ),
  history: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v4h4" />
      <path d="M12 7v6l4 2" />
    </svg>
  ),
  game: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="8" width="18" height="8" rx="4" />
      <path d="M10 12h4" />
      <path d="M12 10v4" />
      <path d="M7 12h.01" />
      <path d="M17 12h.01" />
    </svg>
  ),
};

const Navbar = ({ username, rank, isPro }) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  return (
    <header className="navbar">
      <div className="nav-logo">QuizMaster <span className="logo-accent">AI</span></div>
      <div className="nav-profile-zone">
        <div className="stat-badge rank-badge">
          {/* <span className="badge-icon"><TrophyIcon /></span> */}
          {/* <div className="badge-text"> */}
            {/* <span className="badge-label">RANK</span> */}
            {/* <span className="badge-value">#{rank}</span> */}
          {/* </div> */}
        </div>
        <div className="user-profile-wrapper">
          <button
            className="user-profile"
            type="button"
            onClick={() => setProfileMenuOpen((isOpen) => !isOpen)}
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
          >
            <div className="user-info">
              <span className="user-name">{username}</span>
              {isPro && <span className="pro-tag">Pro Member</span>}
            </div>
            <div className="avatar-fallback">{username.charAt(0)}</div>
          </button>
          {profileMenuOpen && (
            <ul className="profile-menu" role="menu">
              <li className="profile-menu-item" role="menuitem">
                <button className="profile-menu-btn" type="button">
                  <span className="profile-menu-icon"><UserIcon /></span>
                  Profile
                </button>
              </li>
              <li className="profile-menu-item" role="menuitem">
                <button className="profile-menu-btn" type="button">
                  <span className="profile-menu-icon"><SettingsIcon /></span>
                  Settings
                </button>
              </li>
              <li className="profile-menu-item" role="menuitem">
                <button className="profile-menu-btn profile-menu-danger" type="button">
                  <LogoutIcon />
                  Logout
                </button>
              </li>
            </ul>
          )}
        </div>
      </div>
    </header>
  );
};

const PublicRoomRow = ({ icon, name, players, maxPlayers, timeLeft, isFull, onJoin }) => {
  return (
    <div className={`room-row ${isFull ? 'room-full' : ''}`}>
      <div className="room-meta-left">
        <div className="room-icon-wrapper">{icon}</div>
        <div className="room-details">
          <h4 className="room-row-title">{name}</h4>
          <div className="room-sub-stats">
            <span className="stat-item"><UsersIcon /> {players}/{maxPlayers} Players</span>
            {timeLeft && <span className="stat-item"><ClockIcon /> {timeLeft}</span>}
          </div>
        </div>
      </div>
      <button 
        className={`room-action-btn ${isFull ? 'btn-full' : 'btn-join'}`} 
        disabled={isFull}
        onClick={onJoin}
      >
        {isFull ? 'Full' : 'Join'}
      </button>
    </div>
  );
};

// --- Main Dashboard Component ---

const Home = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [privateCode, setPrivateCode] = useState('');
  const [isCreateRoomModalOpen, setIsCreateRoomModalOpen] = useState(false);
  const [isUploadPdfModalOpen, setIsUploadPdfModalOpen] = useState(false);
  const [isWaitingRoomModalOpen, setIsWaitingRoomModalOpen] = useState(false);
  const [isUserHost, setIsUserHost] = useState(true);

  // Sample Mock Data matching the new UI layout
  const rooms = [
    { id: 1, icon: roomIcons.js(), name: "JS Wizards Pro", players: 8, maxPlayers: 10, timeLeft: "2m left", isFull: false },
    { id: 2, icon: roomIcons.brain(), name: "AI Ethics Trivia", players: 4, maxPlayers: 12, timeLeft: "Starting...", isFull: false },
    { id: 3, icon: roomIcons.history(), name: "World History Blitz", players: 11, maxPlayers: 20, timeLeft: "5m left", isFull: false },
    { id: 4, icon: roomIcons.game(), name: "Gaming Culture", players: 15, maxPlayers: 15, timeLeft: null, isFull: true },
  ];

  const filteredRooms = rooms.filter(room => 
    room.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="home-wrapper">
      {/* 1. Grid Background Structure */}
      <div className="grid-bg"></div>

      {/* 2. Soft Colored Ambient Blobs */}
      <div className="bg-blob blob-1"></div>
      <div className="bg-blob blob-2"></div>

      <div className="dashboard-app">
        <Navbar username="Alex Rivera" rank="1,402" isPro={true} />
      
      <div className="dashboard-welcome">
        <h1>Welcome back, Alex</h1>
        <p>Ready to climb the global leaderboard today?</p>
      </div>

      <div className="dashboard-grid">
        {/* Left Section: Public Rooms Panel */}
        <section className="panel public-rooms-panel">
          <div className="panel-header">
            <div className="panel-header-title">
              <span className="globe-icon"><GlobeIcon /></span>
              <h2>Public Rooms</h2>
            </div>
            <span className="live-indicator">● LIVE NOW</span>
          </div>

          <div className="search-bar-container">
            <span className="search-icon"><SearchIcon /></span>
            <input 
              type="text" 
              placeholder="Find a battle..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="rooms-stack">
            {filteredRooms.map(room => (
              <PublicRoomRow 
                key={room.id} 
                {...room} 
                onJoin={() => {
                  setIsUserHost(false);
                  setIsWaitingRoomModalOpen(true);
                }}
              />
            ))}
          </div>
        </section>

        {/* Right Section: Quick Actions Panel */}
        <section className="quick-actions-column">
          {/* Action 1: Create Room */}
          <div className="action-box">
            <div className="action-box-header">
              <div className="action-box-icon"><PlusIcon /></div>
              <div>
                <h4>Create Room</h4>
                <p>Start a standard game</p>
              </div>
            </div>
            <button
              className="action-trigger-btn primary-action"
              type="button"
              onClick={() => setIsCreateRoomModalOpen(true)}
            >
              Create Now
            </button>
          </div>

          {/* Action 2: AI Upload */}
          <div className="action-box">
            <div className="action-box-header">
              <div className="action-box-icon pdf-icon"><FileUpIcon /></div>
              <div>
                <h4>AI Upload</h4>
                <p>Quiz from document</p>
              </div>
            </div>
            <button
              className="action-trigger-btn accent-action"
              type="button"
              onClick={() => setIsUploadPdfModalOpen(true)}
            >
              Upload PDF
            </button>
          </div>

          {/* Action 3: Join Private */}
          <div className="action-box private-box">
            <div className="action-box-header">
              <div className="action-box-icon private-icon"><KeyIcon /></div>
              <div>
                <h4>Join Private Room</h4>
              </div>
            </div>
            <input 
              type="text" 
              maxLength="6" 
              placeholder="6-digit code" 
              className="room-code-input"
              value={privateCode}
              onChange={(e) => setPrivateCode(e.target.value.toUpperCase())}
            />
            <button className="action-trigger-btn dynamic-action">Enter Room</button>
          </div>
        </section>
      </div>

      <CreateRoomModal
        isOpen={isCreateRoomModalOpen}
        onClose={() => setIsCreateRoomModalOpen(false)}
        onCreateRoom={() => {
          setIsCreateRoomModalOpen(false);
          setIsUserHost(true);
          setIsWaitingRoomModalOpen(true);
        }}
      />

      <WaitingRoomModal
        isOpen={isWaitingRoomModalOpen}
        onClose={() => setIsWaitingRoomModalOpen(false)}
        isHost={isUserHost}
      />

      <UploadPdfModal
        isOpen={isUploadPdfModalOpen}
        onClose={() => setIsUploadPdfModalOpen(false)}
      />
      </div>
    </div>
  );
};

export default Home;