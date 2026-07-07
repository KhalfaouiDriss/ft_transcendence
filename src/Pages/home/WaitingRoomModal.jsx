import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './WaitingRoomModal.css';

const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m15 18-6-6 6-6"/>
  </svg>
);

export default function WaitingRoomModal({ isOpen, onClose, isHost = true }) {
  const navigate = useNavigate();
  const [timeLeft, setTimeLeft] = useState(60); // 1:00 timer

  // Mock players data (up to 8 players)
  const players = [
    { id: 1, name: 'Alex', rank: '#1,402', isReady: true, isHost: true },
    { id: 2, name: 'Sam', rank: '#2,105', isReady: true, isHost: false },
    { id: 3, name: 'Waiting...', rank: '-', isReady: false, isHost: false },
    { id: 4, name: 'Waiting...', rank: '-', isReady: false, isHost: false },
    { id: 5, name: 'Waiting...', rank: '-', isReady: false, isHost: false },
    // { id: 6, name: 'Waiting...', rank: '-', isReady: false, isHost: false },
    // { id: 7, name: 'Waiting...', rank: '-', isReady: false, isHost: false },
    // { id: 8, name: 'Waiting...', rank: '-', isReady: false, isHost: false },
  ];

  useEffect(() => {
    if (!isOpen) return;
    
    // Simple countdown
    const timer = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="waiting-room-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="waiting-room-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Header: Back button & Timer */}
        <div className="waiting-room-header">
          <button className="back-btn" onClick={onClose} aria-label="Go back">
            <BackIcon />
          </button>
          <div className="timer-display">{formatTime(timeLeft)}</div>
        </div>

        {/* Body: Players Area */}
        <div className="waiting-room-body">
          <div className="players-container">
            {players.map((player, index) => (
              <div key={player.id} className={`player-slot ${player.name === 'Waiting...' ? 'empty-slot' : 'filled-slot'}`}>
                <div className="rank-badge">
                  <span className="rank-label">rank</span>
                  <span className="rank-value">{player.rank}</span>
                </div>
                <div className="player-avatar">
                  {player.name !== 'Waiting...' ? player.name.charAt(0).toUpperCase() : ''}
                </div>
                <span className="player-name">{player.name}</span>
              </div>
            ))}
          </div>
          
          <h3 className="waiting-status">waiting for players</h3>
        </div>

        {/* Footer: Action Buttons */}
        <div className="waiting-room-footer">
          {isHost ? (
            <button 
              className="primary-btn start-game-btn" 
              type="button"
              onClick={() => {
                onClose();
                navigate('/game');
              }}
            >
              Start game
            </button>
          ) : (
            <button className="primary-btn ready-btn" type="button">
              Ready
            </button>
          )}
          <button className="secondary-btn leave-btn" type="button" onClick={onClose}>
            Leave
          </button>
        </div>

      </div>
    </div>
  );
}
