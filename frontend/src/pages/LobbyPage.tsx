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
import { RoomService } from '@/services/room.service';
import './LobbyPage.css';
export const LobbyPage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const stateRoomData = location.state?.roomData as QuizRoom | undefined;

  const [room, setRoom] = useState<QuizRoom | null>(stateRoomData || null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [isLoading, setIsLoading] = useState(!stateRoomData);
  const [isSelfReady, setIsSelfReady] = useState(false);

  useEffect(() => {
    if (roomId) {
      RoomService.getRoomDetails(roomId)
        .then((r) => {
          setRoom(r);
          const mappedPlayers = r.players.map((p: any) => ({
            id: p.userId || p.id,
            nickname: p.nickname,
            avatarUrl: p.avatarUrl || '',
            score: p.score || 0,
            isReady: p.isReady ?? p.ready ?? false,
            isHost: (p.userId || p.id) === r.hostId,
          }));
          setPlayers(mappedPlayers);
          setIsLoading(false);
        })
        .catch((e) => {
          console.error(e);
          showToast('Failed to load room details', 'error');
          navigate('/home');
        });
    }
  }, [roomId, navigate, showToast]);

  useEffect(() => {
    const me = players.find((p) => p.id === user?.id);
    if (me) {
      setIsSelfReady(me.isReady);
    }
  }, [players, user?.id]);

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

  const handleToggleReady = async () => {
    if (!roomId) return;
    try {
      await RoomService.toggleReady(roomId);
      const nextState = !isSelfReady;
      setIsSelfReady(nextState);
      setPlayers((prev) =>
        prev.map((p) => (p.id === user?.id ? { ...p, isReady: nextState } : p))
      );
      wsService.send('room:player_ready', { playerId: user?.id, isReady: nextState });
      showToast(nextState ? 'You are READY!' : 'Status set to NOT READY', nextState ? 'success' : 'info');
    } catch (e: any) {
      showToast(e.response?.data?.error?.message || 'Failed to toggle ready', 'error');
    }
  };

  const handleStartGame = async () => {
    if (!roomId) return;
    const allReady = players.every((p) => p.isReady);
    if (!allReady) {
      showToast('All players must be Ready before starting!', 'warning');
      return;
    }

    try {
      await RoomService.startGame(roomId);
      const gameId = `game_${Date.now()}`;
      showToast('Starting game! Preparing first question...', 'success');
      wsService.send('room:started', { gameId });
      navigate(`/game/${gameId}`, { state: { room, players } });
    } catch (e: any) {
      showToast(e.response?.data?.error?.message || 'Failed to start game', 'error');
    }
  };

  const handleLeaveRoom = async () => {
    if (!roomId) return;
    try {
      if (isHost) {
        await RoomService.disbandRoom(roomId);
      } else {
        await RoomService.leaveRoom(roomId);
      }
      wsService.send('room:player_left', { playerId: user?.id, nickname: user?.nickname });
      showToast('Left the lobby', 'info');
      navigate('/home');
    } catch (e: any) {
      showToast(e.response?.data?.error?.message || 'Failed to leave room', 'error');
      navigate('/home');
    }
  };

  const currentUserPlayer = players.find((p) => p.id === user?.id);
  const isHost = currentUserPlayer?.isHost ?? false;
  const emptySlotsCount = room ? Math.max(0, room.maxPlayers - players.length) : 0;

  if (isLoading || !room) {
    return (
      <div className="lobby-wrapper">
        <BackgroundDecoration />
        <div className="app-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          <h2 style={{ color: 'white' }}>Loading Lobby...</h2>
        </div>
      </div>
    );
  }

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
