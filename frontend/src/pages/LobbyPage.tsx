import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Player, QuizRoom } from '@/types';
import { useToast } from '@/components/ui/Toast';
import { wsService } from '@/services/websocket.service';
import './LobbyPage.css';

export const LobbyPage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const stateRoomData = location.state?.roomData as QuizRoom | undefined;
  const isHostInitial = location.state?.isHost ?? false;

  const [room, setRoom] = useState<QuizRoom>(() => {
    return (
      stateRoomData || {
        id: roomId || 'room_1',
        name: 'Cyberpunk Trivia Arena',
        category: 'Technology',
        subcategories: ['AI & ML', 'Web Dev'],
        isPrivate: false,
        code: 'QUIZ-8492',
        maxPlayers: 6,
        currentPlayersCount: 3,
        questionCount: 8,
        hostId: user?.id || 'usr_1',
        players: [],
        status: 'waiting',
      }
    );
  });

  const [players, setPlayers] = useState<Player[]>([
    {
      id: user?.id || 'usr_1',
      nickname: user?.nickname || 'quizmaster99',
      avatarUrl: user?.avatarUrl || '',
      score: user?.score || 12850,
      isReady: true,
      isHost: isHostInitial || true,
    },
    {
      id: 'usr_2',
      nickname: 'cyber_alex',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      score: 10400,
      isReady: true,
      isHost: false,
    },
    {
      id: 'usr_3',
      nickname: 'neo_matrix',
      avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
      score: 9200,
      isReady: true,
      isHost: false,
    },
        {
      id: user?.id || 'usr_1',
      nickname: user?.nickname || 'quizmaster99',
      avatarUrl: user?.avatarUrl || '',
      score: user?.score || 12850,
      isReady: true,
      isHost: isHostInitial || true,
    },
    {
      id: 'usr_2',
      nickname: 'cyber_alex',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      score: 10400,
      isReady: true,
      isHost: false,
    },
    {
      id: 'usr_3',
      nickname: 'neo_matrix',
      avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
      score: 9200,
      isReady: true,
      isHost: false,
    },
  ]);

  const [isSelfReady, setIsSelfReady] = useState(true);

  // Subscribe to real-time events via WebSocket service
  useEffect(() => {
    const unsubscribeJoin = wsService.on('room:player_joined', (newPlayer: Player) => {
      setPlayers((prev) => [...prev, newPlayer]);
      showToast(`${newPlayer.nickname} joined the lobby!`, 'info');
    });

    const unsubscribeLeave = wsService.on('room:player_left', ({ playerId, nickname }) => {
      setPlayers((prev) => prev.filter((p) => p.id !== playerId));
      showToast(`${nickname} left the room`, 'info');
    });

    const unsubscribeReady = wsService.on('room:player_ready', ({ playerId, isReady }) => {
      setPlayers((prev) =>
        prev.map((p) => (p.id === playerId ? { ...p, isReady } : p))
      );
    });

    const unsubscribeStart = wsService.on('room:started', ({ gameId }) => {
      navigate(`/game/${gameId}`);
    });

    return () => {
      unsubscribeJoin();
      unsubscribeLeave();
      unsubscribeReady();
      unsubscribeStart();
    };
  }, [navigate, showToast]);

  const handleToggleReady = () => {
    const nextState = !isSelfReady;
    setIsSelfReady(nextState);
    setPlayers((prev) =>
      prev.map((p) => (p.id === user?.id ? { ...p, isReady: nextState } : p))
    );
    wsService.send('room:player_ready', { playerId: user?.id, isReady: nextState });
    showToast(nextState ? 'You are READY!' : 'Status set to NOT READY', nextState ? 'success' : 'info');
  };

  const handleStartGame = () => {
    const allReady = players.every((p) => p.isReady);
    if (!allReady) {
      showToast('All players must be Ready before starting!', 'warning');
      return;
    }

    const gameId = `game_${Date.now()}`;
    showToast('Starting game! Preparing first question...', 'success');
    wsService.send('room:started', { gameId });
    navigate(`/game/${gameId}`, { state: { room, players } });
  };

  const handleLeaveRoom = () => {
    wsService.send('room:player_left', { playerId: user?.id, nickname: user?.nickname });
    showToast('Left the lobby', 'info');
    navigate('/home');
  };

  const currentUserPlayer = players.find((p) => p.id === user?.id);
  const isHost = currentUserPlayer?.isHost ?? isHostInitial;
  const emptySlotsCount = Math.max(0, room.maxPlayers - players.length);

  return (
    <div className="lobby-wrapper">
      <BackgroundDecoration showVerticalWordTrains verticalOpacity={0.25} />

      <div className="app-container">
        <Navbar />

        <div className="lobby-header-card">
          <div className="lobby-info">
            <div className="lobby-title-row">
              <Badge variant={room.isPrivate ? 'purple' : 'yellow'}>
                {room.isPrivate ? '🔒 Private Room' : '🌐 Public Room'}
              </Badge>
              {room.code && <span className="room-code-tag">Code: {room.code}</span>}
            </div>
            <h1>{room.name}</h1>
            <p>
              Category: <strong>{room.category}</strong> • Subcategories:{' '}
              {room.subcategories.join(', ')}
            </p>
          </div>

          <div className="lobby-meta">
            <div className="capacity-badge">
              <span>PLAYERS</span>
              <strong>
                {players.length} / {room.maxPlayers}
              </strong>
            </div>
          </div>
        </div>

        {/* PLAYERS GRID */}
        <section className="lobby-grid-section">
          <h2>Lobby Participants</h2>

          <div className="players-slots-grid">
            {/* Active Players */}
            {players.map((p) => (
              <Card
                key={p.id}
                variant="default"
                hoverable={false}
                className={`player-slot-card ${p.id === user?.id ? 'self-card' : ''}`}
              >
                <div className="slot-header">
                  <Avatar src={p.avatarUrl} name={p.nickname} size="lg" isHost={p.isHost} />
                  <Badge variant={p.isReady ? 'green' : 'outline'} size="sm">
                    {p.isReady ? '✓ Ready' : 'Waiting...'}
                  </Badge>
                </div>

                <div className="slot-user-info">
                  <strong>{p.nickname}</strong>
                  <span>{p.score.toLocaleString()} PTS</span>
                </div>
              </Card>
            ))}

            {/* Empty Slots */}
            {Array.from({ length: emptySlotsCount }).map((_, idx) => (
              <div key={idx} className="player-slot-card empty-slot">
                <div className="empty-avatar-circle">+</div>
                <span>Waiting for player...</span>
              </div>
            ))}
          </div>
        </section>

        {/* CONTROLS FOOTER */}
        <div className="lobby-controls">
          <Button variant="danger" size="lg" onClick={handleLeaveRoom}>
            Leave Lobby
          </Button>

          <div className="main-controls">
            <Button
              variant={isSelfReady ? 'secondary' : 'primary'}
              size="lg"
              onClick={handleToggleReady}
            >
              {isSelfReady ? '✕ Set Not Ready' : '✓ Ready Up'}
            </Button>

            {isHost && (
              <Button variant="primary" size="lg" onClick={handleStartGame}>
                Start Game →
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
