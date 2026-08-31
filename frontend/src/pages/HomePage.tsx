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
import { PlayerStats, QuizRoom } from '@/types';
import { useToast } from '@/components/ui/Toast';
import createGameBgImg from '@/assets/create_game_bg.png';
import joinRoomBgImg from '@/assets/join_room_bg.png';
import quickPlayBgImg from '@/assets/quick_play_bg.png';
import discoverRoomsBgImg from '@/assets/discover_rooms_bg.png';
import { RoomService } from '@/services/room.service';
import { stompService } from '@/services/stomp.service';
import { LeaderboardAPI } from '@/services/leaderboard.service';
import { UserService } from '@/services/user.service';
import { getApiErrorMessage } from '@/services/api';
import { useRoom } from '@/app/providers/RoomProvider';

export const HomePage: React.FC = () => {
  const { user, addNotification } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [rooms, setRooms] = useState<QuizRoom[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [isDiscoverModalOpen, setIsDiscoverModalOpen] = useState(false);
  const [topScore, setTopScore] = useState<number>(0);
  const [playerStats, setPlayerStats] = useState<PlayerStats | null>(null);

  const { room: activeRoom, setRoom, setPlayers } = useRoom();

  useEffect(() => {
    if (activeRoom) {
      const destination = activeRoom.status === 'in_game'
        ? `/game/${activeRoom.code}`
        : `/lobby/${activeRoom.code}`;
      navigate(destination, { replace: true });
    }
  }, [activeRoom, navigate]);

  useEffect(() => {
    LeaderboardAPI.getLeaderboard({ page: 1, limit: 1 })
      .then(res => {
        if (res.data && res.data.length > 0) {
          setTopScore(res.data[0].score);
        }
      })
      .catch(() => {
        setTopScore(0);
      });
  }, []);

  useEffect(() => {
    const userId = user?.id;
    if (!userId) return;

    let ignore = false;
    const fetchPlayerStats = () => {
      UserService.getUserStats(userId)
        .then((stats) => {
          if (!ignore) setPlayerStats(stats);
        })
        .catch(() => {
          if (!ignore) setPlayerStats(null);
        });
    };

    fetchPlayerStats();
    window.addEventListener('focus', fetchPlayerStats);

    return () => {
      ignore = true;
      window.removeEventListener('focus', fetchPlayerStats);
    };
  }, [user?.id]);

  const displayedRank = playerStats?.globalRank ?? user?.globalRank ?? 0;
  const displayedScore = playerStats?.totalScore ?? user?.score ?? 0;

  React.useEffect(() => {
    const fetchRooms = () => {
      RoomService.getPublicRooms(0, 50)
        .then(setRooms)
        .catch(() => {
          setRooms([]);
        });
    };
    fetchRooms();

    stompService.connect();
    const unsubscribe = stompService.subscribeToPublicRooms(() => {
      // Delay fetching rooms to ensure the backend transaction has committed
      setTimeout(() => {
        fetchRooms();
      }, 500);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleCreateRoom = async (roomData: Partial<QuizRoom>) => {
    try {
      const room = await RoomService.createRoom(roomData);
      setRoom(room);
      if (room.players) {
        setPlayers(room.players.map((p: any) => ({
          id: p.userId || p.id,
          nickname: p.nickname,
          avatarUrl: p.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.userId || p.id}`,
          score: p.score || 0,
          isReady: p.isReady ?? p.ready ?? false,
          isHost: (p.userId || p.id) === room.hostId,
        })));
      }
      showToast(`Room "${room.name}" created! Entering lobby...`, 'success');
      addNotification(`Room "${room.name}" was created.`, 'success');
      navigate(`/lobby/${room.code}`, { state: { roomData: room, isHost: true } });
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to create room'), 'error');
    }
  };

  const handleJoinPrivateRoom = async (code: string) => {
    try {
      const room = await RoomService.joinRoom(code);
      setRoom(room);
      if (room.players) {
        setPlayers(room.players.map((p: any) => ({
          id: p.userId || p.id,
          nickname: p.nickname,
          avatarUrl: p.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.userId || p.id}`,
          score: p.score || 0,
          isReady: p.isReady ?? p.ready ?? false,
          isHost: (p.userId || p.id) === room.hostId,
        })));
      }
      showToast(`Joined private room! Entering lobby...`, 'success');
      addNotification(`You joined the private room "${room.name}".`, 'success');
      navigate(`/lobby/${room.code}`, { state: { roomData: room, isHost: false } });
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to join room'), 'error');
    }
  };

  const handleJoinPublicRoom = async (roomToJoin: QuizRoom) => {
    try {
      const room = await RoomService.joinRoom(roomToJoin.code!);
      setRoom(room);
      if (room.players) {
        setPlayers(room.players.map((p: any) => ({
          id: p.userId || p.id,
          nickname: p.nickname,
          avatarUrl: p.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.userId || p.id}`,
          score: p.score || 0,
          isReady: p.isReady ?? p.ready ?? false,
          isHost: (p.userId || p.id) === room.hostId,
        })));
      }
      showToast(`Joining ${room.name}...`, 'info');
      addNotification(`You joined "${room.name}".`, 'success');
      navigate(`/lobby/${room.code}`, { state: { roomData: room, isHost: false } });
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to join room'), 'error');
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
    <div className="min-h-screen w-full relative overflow-x-hidden">
      <BackgroundDecoration showVerticalWordTrains verticalOpacity={0.28} />

      <div className="w-full max-w-[1400px] mx-auto px-[35px] pt-[25px] pb-[80px] max-[650px]:px-[18px] max-[650px]:pt-[20px] max-[650px]:pb-[60px]">
        <Navbar />

        {/* WELCOME BANNER & RANK CARD */}
        <div className="flex items-end justify-between gap-[30px] mb-[35px] max-[950px]:flex-col max-[950px]:items-start">
          <div>
            <Badge variant="eyebrow">Aitquiz Arena</Badge>
            <h1 className="text-[clamp(2.3rem,5vw,4.3rem)] tracking-[-0.07em] leading-none font-black mt-[10px]">
              Welcome back, <span className="text-yellow">{user?.nickname || 'Quizzer'}!</span>
            </h1>
            <p className="text-muted mt-[15px] leading-[1.6] text-[1.05rem]">
              Join live trivia rooms, challenge players globally, or generate custom
              AI powered quizzes.
            </p>
          </div>

          <Card variant="rank" className="min-w-[280px] max-[950px]:w-full">
            <div className="flex justify-between items-center mb-[12px]">
              <span className="text-muted text-[0.8rem] font-bold">GLOBAL RANK</span>
              <span className="text-[2.3rem] font-black text-yellow">
                {displayedRank > 0 ? `#${displayedRank}` : '-'}
              </span>
            </div>
            <div className="text-muted text-[0.82rem] mb-[12px]">
              Score: {displayedScore.toLocaleString()} PTS
            </div>
            <ProgressBar 
              progress={topScore > 0 ? Math.min(100, (displayedScore / topScore) * 100) : 0}
              color="yellow" 
              height={6} 
            />
          </Card>
        </div>

        {/* ACTION CARDS GRID */}
        <div className="grid grid-cols-2 gap-[20px] mb-[30px] max-[650px]:grid-cols-1">
          <Card variant="primary" className="!p-0 bg-transparent border-yellow/40 overflow-hidden relative min-h-[250px] cursor-pointer hover:-translate-y-1 transition-transform" onClick={() => setIsCreateModalOpen(true)}>
            <div className="absolute inset-0 w-full h-full z-[1]">
              <img src={createGameBgImg} alt="" className="w-full h-full object-cover object-right opacity-40" />
              <div className="absolute inset-0 w-full h-full bg-[linear-gradient(115deg,rgba(25,23,35,1)_25%,rgba(25,23,35,0.75)_55%,rgba(250,204,21,0.15)_100%)] z-[2]"></div>
            </div>
            <div className="relative z-[3] p-[40px_32px] h-full flex flex-col justify-between">
              <div>
                <h3 className="text-[1.3rem] mb-[8px] text-white">Create Game</h3>
                <p className="text-white/85 leading-[1.6] text-[0.88rem]">Generate a public or private room<br/>with custom AI categories and timer rules.</p>
              </div>
              <Button variant="primary" size="sm" style={{ marginTop: 15 }}>
                Create Room →
              </Button>
            </div>
          </Card>

          <Card variant="action" className="!p-0 bg-transparent border-yellow/40 overflow-hidden relative min-h-[250px] cursor-pointer hover:-translate-y-1 transition-transform" onClick={() => setIsJoinModalOpen(true)}>
            <div className="absolute inset-0 w-full h-full z-[1]">
              <img src={joinRoomBgImg} alt="" className="w-full h-full object-cover object-right opacity-40" />
              <div className="absolute inset-0 w-full h-full bg-[linear-gradient(115deg,rgba(25,23,35,1)_25%,rgba(25,23,35,0.75)_55%,rgba(250,204,21,0.15)_100%)] z-[2]"></div>
            </div>
            <div className="relative z-[3] p-[40px_32px] h-full flex flex-col justify-between">
              <div>
                <h3 className="text-[1.3rem] mb-[8px] text-white">Join Private Room</h3>
                <p className="text-white/85 leading-[1.6] text-[0.88rem]">Enter a unique 4-character room code<br/>to join your friends' private lobby.</p>
              </div>
              <Button variant="secondary" size="sm" style={{ marginTop: 15 }}>
                Enter Code →
              </Button>
            </div>
          </Card>

          <Card variant="action" className="!p-0 bg-transparent border-yellow/40 overflow-hidden relative min-h-[250px] cursor-pointer hover:-translate-y-1 transition-transform" onClick={handleQuickPlay}>
            <div className="absolute inset-0 w-full h-full z-[1]">
              <img src={quickPlayBgImg} alt="" className="w-full h-full object-cover object-right opacity-40" />
              <div className="absolute inset-0 w-full h-full bg-[linear-gradient(115deg,rgba(25,23,35,1)_25%,rgba(25,23,35,0.75)_55%,rgba(250,204,21,0.15)_100%)] z-[2]"></div>
            </div>
            <div className="relative z-[3] p-[40px_32px] h-full flex flex-col justify-between">
              <div>
                <h3 className="text-[1.3rem] mb-[8px] text-white">Quick Play</h3>
                <p className="text-white/85 leading-[1.6] text-[0.88rem]">Jump instantly into the highest activity<br/>public trivia room available right now.</p>
              </div>
              <Button variant="outline" size="sm" style={{ marginTop: 15 }}>
                Play Now →
              </Button>
            </div>
          </Card>

          <Card variant="action" className="!p-0 bg-transparent border-yellow/40 overflow-hidden relative min-h-[250px] cursor-pointer hover:-translate-y-1 transition-transform" onClick={() => setIsDiscoverModalOpen(true)}>
            <div className="absolute inset-0 w-full h-full z-[1]">
              <img src={discoverRoomsBgImg} alt="" className="w-full h-full object-cover object-right opacity-40" />
              <div className="absolute inset-0 w-full h-full bg-[linear-gradient(115deg,rgba(25,23,35,1)_25%,rgba(25,23,35,0.75)_55%,rgba(250,204,21,0.15)_100%)] z-[2]"></div>
            </div>
            <div className="relative z-[3] p-[40px_32px] h-full flex flex-col justify-between">
              <div>
                <h3 className="text-[1.3rem] mb-[8px] text-white">Discover Rooms</h3>
                <p className="text-white/85 leading-[1.6] text-[0.88rem]">Explore all live open trivia lobbies,<br/>filter categories, or host a public match.</p>
              </div>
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