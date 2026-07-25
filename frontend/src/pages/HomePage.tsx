import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RoomCard } from '@/components/room/RoomCard';
import { CreateGameModal } from '@/components/room/CreateGameModal';
import { JoinPrivateRoomModal } from '@/components/room/JoinPrivateRoomModal';
import { DiscoverRoomsModal } from '@/components/room/DiscoverRoomsModal';
import { QuizRoom } from '@/types';
import { useToast } from '@/components/ui/Toast';
import createGameBgImg from '@/assets/create_game_bg.png';
import joinRoomBgImg from '@/assets/join_room_bg.png';
import quickPlayBgImg from '@/assets/quick_play_bg.png';
import discoverRoomsBgImg from '@/assets/discover_rooms_bg.png';
import './HomePage.css';

const MOCK_PUBLIC_ROOMS: QuizRoom[] = [
  {
    id: 'room_1',
    name: 'Cyberpunk Tech Masters',
    category: 'Technology',
    subcategories: ['AI & ML', 'Web Dev'],
    isPrivate: false,
    maxPlayers: 6,
    currentPlayersCount: 3,
    questionCount: 8,
    hostId: 'usr_2',
    players: [],
    status: 'waiting',
  },
  {
    id: 'room_2',
    name: 'Quantum Physics Blitz',
    category: 'Science',
    subcategories: ['Physics', 'Astronomy'],
    isPrivate: false,
    maxPlayers: 8,
    currentPlayersCount: 5,
    questionCount: 10,
    hostId: 'usr_3',
    players: [],
    status: 'waiting',
  },
  {
    id: 'room_3',
    name: 'World History Legends',
    category: 'History',
    subcategories: ['Ancient', 'Middle Ages'],
    isPrivate: false,
    maxPlayers: 6,
    currentPlayersCount: 6,
    questionCount: 6,
    hostId: 'usr_4',
    players: [],
    status: 'waiting',
  },
  {
    id: 'room_4',
    name: 'JavaScript & React Pro',
    category: 'Programming',
    subcategories: ['JavaScript', 'Web Dev'],
    isPrivate: false,
    maxPlayers: 4,
    currentPlayersCount: 2,
    questionCount: 8,
    hostId: 'usr_5',
    players: [],
    status: 'waiting',
  },
  {
    id: 'room_5',
    name: 'World Legends',
    category: 'History',
    subcategories: ['Ancient', 'Middle Ages'],
    isPrivate: false,
    maxPlayers: 6,
    currentPlayersCount: 6,
    questionCount: 6,
    hostId: 'usr_4',
    players: [],
    status: 'waiting',
  },
];

export const HomePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [rooms, setRooms] = useState<QuizRoom[]>(MOCK_PUBLIC_ROOMS);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [isDiscoverModalOpen, setIsDiscoverModalOpen] = useState(false);

  const handleCreateRoom = (roomData: Partial<QuizRoom>) => {
    const newRoomId = `room_${Date.now()}`;
    showToast(`Room "${roomData.name}" created! Entering lobby...`, 'success');
    navigate(`/lobby/${newRoomId}`, { state: { roomData, isHost: true } });
  };

  const handleJoinPrivateRoom = (code: string) => {
    showToast(`Joined private room ${code}! Entering lobby...`, 'success');
    navigate(`/lobby/private_${code}`, { state: { roomCode: code, isHost: false } });
  };

  const handleJoinPublicRoom = (room: QuizRoom) => {
    showToast(`Joining ${room.name}...`, 'info');
    navigate(`/lobby/${room.id}`, { state: { roomData: room, isHost: false } });
  };

  const handleQuickPlay = () => {
    const available = rooms.find((r) => r.currentPlayersCount < r.maxPlayers);
    if (available) {
      handleJoinPublicRoom(available);
    } else {
      showToast('No open public room found. Create your own game!', 'warning');
      setIsCreateModalOpen(true);
    }
  };

  return (
    <div className="home-wrapper">
      <BackgroundDecoration showVerticalWordTrains verticalOpacity={0.28} />

      <div className="app-container">
        <Navbar />

        {/* WELCOME BANNER & RANK CARD */}
        <div className="welcome-section">
          <div className="welcome-text">
            <Badge variant="eyebrow">Aitquiz Arena</Badge>
            <h1>
              Welcome back, <span>{user?.nickname || 'Quizzer'}!</span>
            </h1>
            <p>
              Join live trivia rooms, challenge players globally, or generate custom
              AI powered quizzes.
            </p>
          </div>

          <Card variant="rank" className="rank-card">
            <div className="rank-header">
              <span>GLOBAL RANK</span>
              <span className="rank-number">#{user?.globalRank || 0}</span>
            </div>
            <div className="rank-label">Score: {user?.score?.toLocaleString() || 'ERR'} PTS</div>
            <ProgressBar progress={user?.score ?? -999} color="yellow" height={6} className="rank-bar" />
          </Card>
        </div>

        {/* ACTION CARDS GRID */}
        <div className="action-grid">
          <Card variant="primary" className="action-card primary create-game-card" onClick={() => setIsCreateModalOpen(true)}>
            <div className="create-game-bg">
              <img src={createGameBgImg} alt="" className="create-game-img" />
              <div className="create-game-overlay"></div>
            </div>
            <div className="action-card-content">
              <h3>Create Game</h3>
              <p>Generate a public or private room</p>
              <p> with custom AI categories and timer rules.</p>
              <Button variant="primary" size="sm" style={{ marginTop: 15 }}>
                Create Room →
              </Button>
            </div>
          </Card>

          <Card variant="action" className="action-card join-room-card" onClick={() => setIsJoinModalOpen(true)}>
            <div className="create-game-bg">
              <img src={joinRoomBgImg} alt="" className="create-game-img" />
              <div className="create-game-overlay"></div>
            </div>
            <div className="action-card-content">
              <h3>Join Private Room</h3>
              <p>Enter a unique 4-character room code </p>
              <p>to join your friends' private lobby.</p>
              <Button variant="secondary" size="sm" style={{ marginTop: 15 }}>
                Enter Code →
              </Button>
            </div>
          </Card>

          <Card variant="action" className="action-card quick-play-card" onClick={handleQuickPlay}>
            <div className="create-game-bg">
              <img src={quickPlayBgImg} alt="" className="create-game-img" />
              <div className="create-game-overlay"></div>
            </div>
            <div className="action-card-content">
              <h3>Quick Play</h3>
              <p>Jump instantly into the highest activity</p>
              <p>public trivia room available right now.</p>
              <Button variant="outline" size="sm" style={{ marginTop: 15 }}>
                Play Now →
              </Button>
            </div>
          </Card>

          <Card variant="action" className="action-card discover-rooms-card" onClick={() => setIsDiscoverModalOpen(true)}>
            <div className="create-game-bg">
              <img src={discoverRoomsBgImg} alt="" className="create-game-img" />
              <div className="create-game-overlay"></div>
            </div>
            <div className="action-card-content">
              <h3>Discover Rooms</h3>
              <p>Explore all live open trivia lobbies,</p>
              <p>filter categories, or host a public match.</p>
              <Button variant="secondary" size="sm" style={{ marginTop: 15 }}>
                Browse Rooms ({rooms.length}) →
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* MODALS & DRAWERS */}
      <CreateGameModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateRoom={handleCreateRoom}
      />

      <JoinPrivateRoomModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onJoinRoom={handleJoinPrivateRoom}
      />

      <DiscoverRoomsModal
        isOpen={isDiscoverModalOpen}
        onClose={() => setIsDiscoverModalOpen(false)}
        rooms={rooms}
        onJoinRoom={handleJoinPublicRoom}
        onHostNewRoom={() => setIsCreateModalOpen(true)}
      />
    </div>
  );
};
