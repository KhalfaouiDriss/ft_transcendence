import React, { useState, useEffect } from 'react';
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
import { RoomService } from '@/services/room.service';
import { stompService } from '@/services/stomp.service';
import { LeaderboardAPI } from '@/services/leaderboard.service';
import { UserService } from '@/services/user.service';
import './HomePage.css';

export const HomePage: React.FC = () => {
  const { user, updateUser } = useAuth();
  // const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [rooms, setRooms] = useState<QuizRoom[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [isDiscoverModalOpen, setIsDiscoverModalOpen] = useState(false);
  const [topScore, setTopScore] = useState<number>(0);

  useEffect(() => {
    UserService.getMe()
      .then(me => {
        if (me) updateUser(me);
      })
      .catch(console.error);

    LeaderboardAPI.getLeaderboard({ page: 1, limit: 1 })
      .then(res => {
        if (res.data && res.data.length > 0) {
          setTopScore(res.data[0].score);
        }
      })
      .catch(console.error);
  }, []);

  React.useEffect(() => {
    const fetchRooms = () => {
      RoomService.getPublicRooms(0, 50).then(setRooms).catch(console.error);
    };
    fetchRooms();

    const token = localStorage.getItem('access_token') || localStorage.getItem('token') || 'cookie_auth';
    if (token) {
      stompService.connect(token);
    }
    const unsubscribe = stompService.subscribeToPublicRooms(() => {
      fetchRooms();
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleCreateRoom = async (roomData: Partial<QuizRoom>) => {
    try {
      const room = await RoomService.createRoom(roomData);
      showToast(`Room "${room.name}" created! Entering lobby...`, 'success');
      navigate(`/lobby/${room.code}`, { state: { roomData: room, isHost: true } });
    } catch (e: any) {
      showToast(e.response?.data?.error?.message || 'Failed to create room', 'error');
    }
  };

  const handleJoinPrivateRoom = async (code: string) => {
    try {
      const room = await RoomService.joinRoom(code);
      showToast(`Joined private room! Entering lobby...`, 'success');
      navigate(`/lobby/${room.code}`, { state: { roomData: room, isHost: false } });
    } catch (e: any) {
      showToast(e.response?.data?.error?.message || 'Failed to join room', 'error');
    }
  };

  const handleJoinPublicRoom = async (roomToJoin: QuizRoom) => {
    try {
      const room = await RoomService.joinRoom(roomToJoin.code!);
      showToast(`Joining ${room.name}...`, 'info');
      navigate(`/lobby/${room.code}`, { state: { roomData: room, isHost: false } });
    } catch (e: any) {
      showToast(e.response?.data?.error?.message || 'Failed to join room', 'error');
    }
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
              <span className="rank-number">#{user?.globalRank || -999}</span>
            </div>
            <div className="rank-label">Score: {user?.score?.toLocaleString() || 'ERR'} PTS</div>
            <ProgressBar 
              progress={topScore > 0 ? Math.min(100, ((user?.score || 0) / topScore) * 100) : 0} 
              color="yellow" 
              height={6} 
              className="rank-bar" 
            />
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
