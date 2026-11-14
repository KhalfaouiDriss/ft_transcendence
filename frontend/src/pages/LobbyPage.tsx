import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { useRoom } from '@/app/providers/RoomProvider';
import { Navbar } from '@/components/layout/Navbar';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { useToast } from '@/components/ui/Toast';
import { wsService } from '@/services/websocket.service';
import { RoomService, mapRoomParticipantToPlayer, normalizeRoomCode } from '@/services/room.service';
import { getApiErrorMessage } from '@/services/api';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export const LobbyPage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const { room, players, isLoading, isStarting, showRulesOverlay, setRoom, setPlayers, setIsStarting } = useRoom();

  const [isSelfReady, setIsSelfReady] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const isTargetRoom = Boolean(
    roomId && room?.code && normalizeRoomCode(room.code) === normalizeRoomCode(roomId)
  );
  const targetRoom = isTargetRoom ? room : null;

  useEffect(() => {
    setLoadError(null);
  }, [roomId]);

  // Resolve a shared lobby link once the provider has loaded that exact room.
  // If the room is already running, the lobby URL should continue into the
  // game. Waiting rooms are joined here so a pasted private-room link behaves
  // the same as joining from the Home page.
  useEffect(() => {
    if (isLoading || !roomId || !targetRoom || isJoining) return;

    const roomCode = targetRoom.code || roomId;
    const currentUserIsParticipant = (targetRoom.players || []).some(
      (player) => String(player.id).toLowerCase() === String(user?.id).toLowerCase()
    );

    if (targetRoom.status === 'in_game') {
      if (currentUserIsParticipant) {
        navigate(`/game/${roomCode}`, { replace: true });
      } else {
        setLoadError('This game has already started and you are not a participant.');
      }
      return;
    }

    if (targetRoom.status !== 'waiting') {
      setLoadError('This room is no longer available.');
      return;
    }

    if (currentUserIsParticipant) return;

    let cancelled = false;
    setIsJoining(true);
    setLoadError(null);

    RoomService.joinRoom(roomCode)
      .then((joinedRoom) => {
        if (cancelled) return;
        setRoom(joinedRoom);
        setPlayers((joinedRoom.players || []).map((player) =>
          mapRoomParticipantToPlayer(player, joinedRoom.hostId)
        ));
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(getApiErrorMessage(error, 'Could not join this room.'));
        }
      })
      .finally(() => {
        if (!cancelled) setIsJoining(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isLoading, roomId, targetRoom, user?.id, isJoining, navigate, setRoom, setPlayers]);

  useEffect(() => {
    if (!user?.id) return;
    const me = players.find((p) => String(p.id).toLowerCase() === String(user.id).toLowerCase());
    if (me) {
      setIsSelfReady(Boolean(me.isReady));
    }
  }, [players, user?.id]);

  const handleToggleReady = () => {
    const targetCode = room?.code || roomId;
    if (!targetCode) return;
    wsService.send('room:player_ready', { roomCode: targetCode });
    showToast(isSelfReady ? 'Ready status updated.' : 'You are ready for the game!', 'success');
  };

  const handleStartGame = () => {
    const targetCode = room?.code || roomId;
    if (!targetCode) return;
    setIsStarting(true);
    wsService.send('room:started', { roomCode: targetCode });
    showToast('Game is starting...', 'info');
  };

  const handleLeaveRoom = async () => {
    if (!roomId) return;
    try {
      const wasHost = isHost;
      if (isHost) {
        await RoomService.disbandRoom(roomId);
      } else {
        await RoomService.leaveRoom(roomId);
      }
      showToast(wasHost ? 'Room deleted successfully.' : 'Left the lobby successfully.', 'success');
      setRoom(null);
      setPlayers([]);
      navigate('/home');
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to leave room'), 'error');
      navigate('/home');
    }
  };

  const currentUserPlayer = players.find(
    (p) => String(p.id).toLowerCase() === String(user?.id).toLowerCase()
  );
  const isHost = currentUserPlayer?.isHost ?? false;
  const emptySlotsCount = room ? Math.max(0, room.maxPlayers - players.length) : 0;
  const isAllReady = players.filter((p) => !p.isHost).every((p) => p.isReady);

  if (isLoading || isJoining) {
    return (
      <div className="min-h-screen w-full relative overflow-x-hidden">
        <BackgroundDecoration />
        <main id="main-content" tabIndex={-1} data-route-loading className="w-full max-w-[1400px] mx-auto px-[35px] flex justify-center items-center min-h-screen">
          <LoadingSpinner size="lg" label={isJoining ? 'Joining lobby...' : 'Loading lobby...'} />
        </main>
      </div>
    );
  }

  if (!targetRoom || loadError) {
    return (
      <div className="min-h-screen w-full relative overflow-x-hidden">
        <BackgroundDecoration />
        <main id="main-content" tabIndex={-1} className="w-full max-w-[700px] mx-auto px-[35px] flex flex-col justify-center items-center text-center gap-[20px] min-h-screen">
          <h2 className="text-white text-[1.5rem]">Unable to open this room</h2>
          <p className="text-muted">{loadError || 'This room could not be found.'}</p>
          <Button variant="primary" size="lg" onClick={() => navigate('/home', { replace: true })}>
            Return Home
          </Button>
        </main>
      </div>
    );
  }

  const resolvedRoom = targetRoom;

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden">
      <BackgroundDecoration />

      <div className="w-full max-w-[1400px] mx-auto px-[35px] pt-[25px] pb-[80px] max-[700px]:px-[18px]">
        <Navbar />

        <main id="main-content" tabIndex={-1}>

        {/* LOBBY HEADER CARD */}
        <Card variant="plain" hoverable={false} className="flex items-center justify-between p-[30px] rounded-[24px] bg-[linear-gradient(145deg,rgba(255,255,255,0.08),rgba(255,255,255,0.025))] backdrop-blur-[20px] mb-[35px] max-[700px]:flex-col max-[700px]:items-start max-[700px]:gap-[20px]">
          <div>
            <div className="flex items-center gap-[12px] mb-[12px]">
              <Badge variant={resolvedRoom.isPrivate ? 'purple' : 'yellow'}>
                {resolvedRoom.isPrivate ? '🔒 Private Room' : '🌐 Public Room'}
              </Badge>
              {resolvedRoom.code && (
                <span className="text-[0.85rem] font-[800] text-yellow tracking-[0.08em] p-[4px_10px] rounded-[6px] bg-[rgba(250,204,21,0.1)] border border-dashed border-[rgba(250,204,21,0.3)]">
                  Code: {resolvedRoom.code}
                </span>
              )}
            </div>
            <h1 className="text-[clamp(1.8rem,4vw,3rem)] tracking-[-0.05em] text-white mb-[8px]">{resolvedRoom.name}</h1>
            <p className="text-muted text-[0.95rem]">
              Category: <strong className="text-text">{resolvedRoom.category}</strong> • Subcategory:{' '}
              {resolvedRoom.subcategory}
            </p>
          </div>

          <div className="max-[700px]:w-full">
            <div className="text-center p-[16px_24px] rounded-[16px] border border-border bg-[rgba(0,0,0,0.3)] max-[700px]:w-full">
              <span className="block text-[0.75rem] text-muted font-[700] mb-[4px]">PLAYERS</span>
              <strong className="text-[1.8rem] text-yellow">
                {players.length} / {resolvedRoom.maxPlayers}
              </strong>
            </div>
          </div>
        </Card>

        {/* PLAYERS GRID */}
        <section className="mb-[40px]">
          <h2 className="text-[1.4rem] text-white mb-[20px]">Lobby Participants</h2>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[18px]">
            {/* Active Players */}
            {players.map((p, pIdx) => (
              <Card
                key={p.id || `lobby-p-${p.nickname}-${pIdx}`}
                variant="default"
                hoverable={false}
                className={`flex flex-col gap-[16px] p-[20px] ${p.id === user?.id ? 'border-[rgba(250,204,21,0.5)] bg-[linear-gradient(135deg,rgba(250,204,21,0.1),rgba(255,255,255,0.03))]' : ''}`}
              >
                <div className="flex items-start justify-between">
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

                <div>
                  <strong className="block text-[1.05rem] text-white">{p.nickname}</strong>
                  <span className="block text-[0.78rem] text-muted mt-[2px]">{p.score.toLocaleString()} PTS</span>
                </div>
              </Card>
            ))}

            {/* Empty Slots */}
            {Array.from({ length: emptySlotsCount }).map((_, idx) => (
              <Card variant="plain" hoverable={false} key={`empty-slot-${idx}`} className="flex flex-col items-center justify-center p-[30px_20px] gap-[12px] border-dashed rounded-[20px] bg-[rgba(255,255,255,0.015)] text-muted text-[0.85rem]">
                <div className="w-[48px] h-[48px] rounded-full border border-dashed border-border flex items-center justify-center text-[1.2rem]">+</div>
                <span>Waiting for player...</span>
              </Card>
            ))}
          </div>
        </section>

        <details className="mb-[24px] p-[16px] border border-border rounded-[12px] text-muted">
          <summary className="cursor-pointer text-yellow font-bold">Read the rules before starting</summary>
          <p className="mt-[10px]">Rounds are synchronized with the other players and use a server-controlled countdown. Answers are final once submitted. Answer speed affects scoring, so the timer cannot be paused during a match.</p>
          <p className="mt-[8px]">Use Tab to focus an answer, then Enter or Space to submit it. A–D and 1–4 shortcuts work only while an answer option has focus.</p>
        </details>

        {/* CONTROLS FOOTER */}
        <div className="flex items-center justify-between pt-[25px] border-t border-border flex-wrap gap-[20px] max-[700px]:flex-col-reverse max-[700px]:items-stretch">
          <Button variant="danger" size="lg" onClick={handleLeaveRoom} disabled={isStarting || showRulesOverlay}>
            Leave Lobby
          </Button>

          <div className="flex items-center gap-[15px] max-[700px]:flex-col max-[700px]:items-stretch">
            {!isHost && (
              <Button
                variant={isSelfReady ? 'secondary' : 'primary'}
                size="lg"
                onClick={handleToggleReady}
                disabled={isStarting || showRulesOverlay}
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
        </main>
      </div>
    </div>
  );
};
