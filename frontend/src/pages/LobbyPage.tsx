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
import { RoomService } from '@/services/room.service';
import { getApiErrorMessage } from '@/services/api';

export const LobbyPage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const { room, players, isLoading, isStarting, setRoom, setPlayers, setIsStarting } = useRoom();

  const [isSelfReady, setIsSelfReady] = useState(false);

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
      wsService.send('room:player_left', { playerId: user?.id, nickname: user?.nickname });
      showToast(wasHost ? 'Room deleted successfully.' : 'Left the lobby successfully.', 'success');
      setRoom(null);
      setPlayers([]);
      navigate('/home');
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to leave room'), 'error');
      navigate('/home');
    }
  };

  const currentUserPlayer = players.find((p) => p.id === user?.id);
  const isHost = currentUserPlayer?.isHost ?? false;
  const emptySlotsCount = room ? Math.max(0, room.maxPlayers - players.length) : 0;
  const isAllReady = players.filter((p) => !p.isHost).every((p) => p.isReady);

  if (isLoading || !room) {
    return (
      <div className="min-h-screen w-full relative overflow-x-hidden">
        <BackgroundDecoration />
        <div className="w-full max-w-[1400px] mx-auto px-[35px] flex justify-center items-center h-screen">
          <h2 className="text-white">Loading Lobby...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden">
      <BackgroundDecoration showVerticalWordTrains verticalOpacity={0.25} />

      <div className="w-full max-w-[1400px] mx-auto px-[35px] pt-[25px] pb-[80px] max-[700px]:px-[18px]">
        <Navbar />

        {/* LOBBY HEADER CARD */}
        <div className="flex items-center justify-between p-[30px] rounded-[24px] border border-border bg-[linear-gradient(145deg,rgba(255,255,255,0.08),rgba(255,255,255,0.025))] backdrop-blur-[20px] mb-[35px] max-[700px]:flex-col max-[700px]:items-start max-[700px]:gap-[20px]">
          <div>
            <div className="flex items-center gap-[12px] mb-[12px]">
              <Badge variant={room.isPrivate ? 'purple' : 'yellow'}>
                {room.isPrivate ? '🔒 Private Room' : '🌐 Public Room'}
              </Badge>
              {room.code && (
                <span className="text-[0.85rem] font-[800] text-yellow tracking-[0.08em] p-[4px_10px] rounded-[6px] bg-[rgba(250,204,21,0.1)] border border-dashed border-[rgba(250,204,21,0.3)]">
                  Code: {room.code}
                </span>
              )}
            </div>
            <h1 className="text-[clamp(1.8rem,4vw,3rem)] tracking-[-0.05em] text-white mb-[8px]">{room.name}</h1>
            <p className="text-muted text-[0.95rem]">
              Category: <strong className="text-text">{room.category}</strong> • Subcategories:{' '}
              {room.subcategories.join(', ')}
            </p>
          </div>

          <div className="max-[700px]:w-full">
            <div className="text-center p-[16px_24px] rounded-[16px] border border-border bg-[rgba(0,0,0,0.3)] max-[700px]:w-full">
              <span className="block text-[0.75rem] text-muted font-[700] mb-[4px]">PLAYERS</span>
              <strong className="text-[1.8rem] text-yellow">
                {players.length} / {room.maxPlayers}
              </strong>
            </div>
          </div>
        </div>

        {/* PLAYERS GRID */}
        <section className="mb-[40px]">
          <h2 className="text-[1.4rem] text-white mb-[20px]">Lobby Participants</h2>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[18px]">
            {/* Active Players */}
            {players.map((p) => (
              <Card
                key={p.id}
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
              <div key={idx} className="flex flex-col items-center justify-center p-[30px_20px] gap-[12px] border border-dashed border-border rounded-[20px] bg-[rgba(255,255,255,0.015)] text-muted text-[0.85rem]">
                <div className="w-[48px] h-[48px] rounded-full border border-dashed border-border flex items-center justify-center text-[1.2rem] text-muted">+</div>
                <span>Waiting for player...</span>
              </div>
            ))}
          </div>
        </section>

        {/* CONTROLS FOOTER */}
        <div className="flex items-center justify-between pt-[25px] border-t border-border flex-wrap gap-[20px] max-[700px]:flex-col-reverse max-[700px]:items-stretch">
          <Button variant="danger" size="lg" onClick={handleLeaveRoom}>
            Leave Lobby
          </Button>

          <div className="flex items-center gap-[15px] max-[700px]:flex-col max-[700px]:items-stretch">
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
    </div>
  );
};