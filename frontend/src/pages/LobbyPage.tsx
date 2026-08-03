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
  const [isStarting, setIsStarting] = useState(false);
  const [showRulesOverlay, setShowRulesOverlay] = useState(false);

  useEffect(() => {
    if (roomId) {
      RoomService.getRoomDetails(roomId)
        .then((r) => {
          // If the game is already in progress, redirect to the game page
          const statusLower = (r.status || '').toLowerCase();
          if (statusLower === 'in_game' || statusLower === 'in_progress') {
            showToast('Game is already in progress! Joining...', 'info');
            navigate(`/game/${r.code || roomId}`, { replace: true });
            return;
          }
          // If the room is disbanded or finished, redirect home
          if (statusLower === 'disbanded' || statusLower === 'finished') {
            showToast('This room is no longer available.', 'warning');
            navigate('/home', { replace: true });
            return;
          }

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

          // Check if current user is in the room, if not try to re-join (handles refresh)
          const isParticipant = mappedPlayers.some(
            (p: Player) => user?.id && String(p.id).toLowerCase() === String(user.id).toLowerCase()
          );
          if (!isParticipant && user?.id) {
            RoomService.joinRoom(roomId)
              .then((joinedRoom) => {
                setRoom(joinedRoom);
                const rejoinedPlayers = joinedRoom.players.map((p: any) => ({
                  id: p.userId || p.id,
                  nickname: p.nickname,
                  avatarUrl: p.avatarUrl || '',
                  score: p.score || 0,
                  isReady: p.isReady ?? p.ready ?? false,
                  isHost: (p.userId || p.id) === joinedRoom.hostId,
                }));
                setPlayers(rejoinedPlayers);
              })
              .catch((joinErr) => {
                console.warn('Could not re-join room:', joinErr);
              });
          }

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
    if (!user?.id) return;
    const me = players.find((p) => String(p.id).toLowerCase() === String(user.id).toLowerCase());
    if (me) {
      setIsSelfReady(Boolean(me.isReady));
    }
  }, [players, user?.id]);

  // Subscribe to real-time events via WebSocket service
  useEffect(() => {
    const roomCode = room?.code || roomId;
    if (!roomCode) return;

    const token = localStorage.getItem('access_token') || localStorage.getItem('token') || 'cookie_auth';
    const unsubRoom = wsService.subscribeToRoom(roomCode, token);

    const unsubscribeJoin = wsService.on('room:player_joined', (data: any) => {
      const pId = data?.id || data?.userId;
      if (!pId) return;

      const nickname = data.nickname || data.userNickname || 'Player';

      setPlayers((prev) => {
        const exists = prev.some((p) => String(p.id).toLowerCase() === String(pId).toLowerCase());
        if (exists) return prev;

        showToast(`${nickname} joined the lobby!`, 'info');
        const newPlayer: Player = {
          id: pId,
          nickname,
          avatarUrl: data.avatarUrl || '',
          score: data.score || 0,
          isReady: Boolean(data.isReady ?? false),
          isHost: Boolean(data.isHost ?? false),
        };
        return [...prev, newPlayer];
      });
    });

    const unsubscribeLeave = wsService.on('room:player_left', (data: any) => {
      const playerId = data?.id || data?.userId || data?.playerId;
      if (!playerId) return;

      const nickname = data?.nickname || data?.userNickname || 'A player';

      setPlayers((prev) => {
        const exists = prev.some((p) => String(p.id).toLowerCase() === String(playerId).toLowerCase());
        if (!exists) return prev;

        showToast(`${nickname} left the room`, 'info');
        return prev.filter((p) => String(p.id).toLowerCase() !== String(playerId).toLowerCase());
      });
    });

    const unsubscribeReady = wsService.on('room:player_ready', (updatedData: any) => {
      const roomPlayers = updatedData?.players || updatedData?.participants;
      if (roomPlayers) {
        const mapped = roomPlayers.map((p: any) => {
          const pId = p.id || p.userId;
          return {
            id: pId,
            nickname: p.nickname || p.userNickname,
            avatarUrl: p.avatarUrl || '',
            score: p.score || 0,
            isReady: Boolean(p.isReady ?? p.ready ?? false),
            isHost: Boolean(p.isHost ?? (pId && updatedData.hostId && String(pId).toLowerCase() === String(updatedData.hostId).toLowerCase())),
          };
        });
        setPlayers(mapped);
      } else if (updatedData?.playerId) {
        setPlayers((prev) =>
          prev.map((p) =>
            String(p.id).toLowerCase() === String(updatedData.playerId).toLowerCase()
              ? { ...p, isReady: Boolean(updatedData.isReady) }
              : p
          )
        );
      }
    });

    const unsubscribeStart = wsService.on('room:started', () => {
      const activeCode = room?.code || roomId;
      setShowRulesOverlay(true);
      // Give players time to read rules while AI generation happens in the background (mocked by delay)
      setTimeout(() => {
        navigate(`/game/${activeCode}`, { state: { room, players } });
      }, 5000);
    });

    const unsubscribeDisbanded = wsService.on('room:disbanded', () => {
      showToast('The room has been canceled by the host.', 'warning');
      navigate('/home');
    });

    return () => {
      if (typeof unsubRoom === 'function') unsubRoom();
      unsubscribeJoin();
      unsubscribeLeave();
      unsubscribeReady();
      unsubscribeStart();
      unsubscribeDisbanded();
    };
  }, [room?.code, roomId, navigate, showToast]);

  const handleToggleReady = () => {
    const targetCode = room?.code || roomId;
    if (!targetCode) return;

    // Send STOMP ready toggle — the backend WebSocketController handles the DB mutation
    // and broadcasts the updated room state to /topic/room/{code}/state (PLAYER_READY event).
    // The room:player_ready listener above will update local state for ALL clients.
    wsService.send('room:player_ready', { roomCode: targetCode });
  };

  const handleStartGame = () => {
    const targetCode = room?.code || roomId;
    if (!targetCode) return;

    setIsStarting(true);
    // Send STOMP start — the backend GameOrchestrator handles game creation,
    // broadcasts GAME_STARTED to all subscribers, and begins question scheduling.
    // The room:started listener above handles showing the rules overlay and navigating.
    wsService.send('room:started', { roomCode: targetCode });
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
  const isAllReady = players.filter((p) => !p.isHost).every((p) => p.isReady);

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
                  {!p.isHost ? (
                    <Badge variant={p.isReady ? 'green' : 'outline'} size="sm">
                      {p.isReady ? '✓ Ready' : 'Waiting...'}
                    </Badge>
                  ) : (
                    <Badge variant="purple" size="sm">
                      ★ Host
                    </Badge>
                  )}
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
            {!isHost && (
              <Button
                variant={isSelfReady ? 'secondary' : 'primary'}
                size="lg"
                onClick={handleToggleReady}
              >
                {isSelfReady ? '✕ Set Not Ready' : '✓ Ready Up'}
              </Button>
            )}

            {isHost && (
              <Button 
                variant="primary" 
                size="lg" 
                onClick={handleStartGame}
                disabled={!isAllReady || isStarting}
                title={!isAllReady ? "All players must be ready to start" : ""}
              >
                {isStarting ? "Starting..." : "Start Game →"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {showRulesOverlay && (
        <div className="rules-overlay">
          <div className="rules-content">
            <h2>Generating Arena...</h2>
            <h3>Rules of the Game</h3>
            <ul className="rules-list">
              <li>1 - You <strong>can't undo</strong> your answer once submitted.</li>
              <li>2 - Using <strong>hints</strong> will deduct points from your final score.</li>
              <li>3 - <strong>Think</strong>, <strong>Master</strong>, <strong>Enjoy!</strong></li>
            </ul>
            <div className="rules-spinner"></div>
          </div>
        </div>
      )}
    </div>
  );
};
