import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { QuizRoom, Player } from '@/types';
import { RoomService, mapRoomParticipantToPlayer, normalizeRoomCode } from '@/services/room.service';
import { wsService } from '@/services/websocket.service';
import { useAuth } from './AuthProvider';
import { useToast } from '@/components/ui/Toast';

interface RoomContextType {
  room: QuizRoom | null;
  players: Player[];
  isLoading: boolean;
  isStarting: boolean;
  showRulesOverlay: boolean;
  setRoom: React.Dispatch<React.SetStateAction<QuizRoom | null>>;
  setPlayers: React.Dispatch<React.SetStateAction<Player[]>>;
  setIsStarting: React.Dispatch<React.SetStateAction<boolean>>;
}

const RoomContext = createContext<RoomContextType | undefined>(undefined);

export const RoomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [room, setRoom] = useState<QuizRoom | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [showRulesOverlay, setShowRulesOverlay] = useState(false);
  const startTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { user, isAuthenticated, addNotification } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  // A lobby URL identifies the room to restore. This matters on a hard refresh
  // (and for shared private-room links), where there may be no active-room
  // context yet for the current browser session.
  const requestedLobbyCode = (() => {
    const rawCode = location.pathname.match(/^\/lobby\/([^/]+)/i)?.[1];
    if (!rawCode) return null;
    try {
      return normalizeRoomCode(decodeURIComponent(rawCode));
    } catch {
      return normalizeRoomCode(rawCode);
    }
  })();
  const navigatedRoom = (location.state as { roomData?: QuizRoom } | null)?.roomData;

  // 1. Fetch active room on mount (or when auth state changes)
  useEffect(() => {
    if (!isAuthenticated) {
      setRoom(null);
      setPlayers([]);
      setIsLoading(false);
      return;
    }

    const navigatedRoomCode = navigatedRoom?.code ? normalizeRoomCode(navigatedRoom.code) : null;
    if (requestedLobbyCode && navigatedRoom && navigatedRoomCode === requestedLobbyCode) {
      setRoom(navigatedRoom);
      setPlayers((navigatedRoom.players || []).map((p: any) =>
        mapRoomParticipantToPlayer(p, navigatedRoom.hostId)
      ));
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setRoom(null);
    setPlayers([]);

    let cancelled = false;
    const roomRequest = requestedLobbyCode
      ? RoomService.roomExists(requestedLobbyCode).then((exists) =>
          exists ? RoomService.getRoomDetails(requestedLobbyCode) : null
        )
      : RoomService.getActiveRoom();

    roomRequest
      .then((activeRoom) => {
        if (cancelled) return;

        if (activeRoom) {
          setRoom(activeRoom);
          const mappedPlayers = (activeRoom.players || []).map((p: any) =>
            mapRoomParticipantToPlayer(p, activeRoom.hostId)
          );
          setPlayers(mappedPlayers);
        }
      })
      .catch(() => {
        // The page owning a requested room code renders a useful error state.
        // Clearing the context here also prevents a previous room from being
        // displayed after navigating to a different/stale link.
        if (!cancelled) {
          setRoom(null);
          setPlayers([]);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, requestedLobbyCode, navigatedRoom]);

  // 2. Subscribe to STOMP if there's an active room
  useEffect(() => {
    if (!room || !room.code) return;

    const unsubRoom = wsService.subscribeToRoom(room.code);

    const unsubscribeJoin = wsService.on('room:player_joined', (data: any) => {
      const pId = data?.id || data?.userId;
      if (!pId) return;
      const nickname = data.nickname || data.userNickname || 'Player';
      setPlayers((prev) => {
        if (prev.some((p) => String(p.id).toLowerCase() === String(pId).toLowerCase())) return prev;
        showToast(`${nickname} joined the lobby!`, 'info');
        if (String(pId).toLowerCase() !== String(user?.id).toLowerCase()) {
          addNotification(`${nickname} joined ${room.name || 'your lobby'}.`, 'info');
        }
        return [...prev, {
          id: pId,
          nickname,
          avatarUrl: data.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${pId}`,
          score: data.score || 0,
          isReady: Boolean(data.isReady ?? false),
          isHost: Boolean(data.isHost ?? false),
        }];
      });
    });

    const unsubscribeLeave = wsService.on('room:player_left', (data: any) => {
      const playerId = data?.id || data?.userId || data?.playerId;
      if (!playerId) return;
      const nickname = data?.nickname || data?.userNickname || 'A player';
      setPlayers((prev) => {
        if (!prev.some((p) => String(p.id).toLowerCase() === String(playerId).toLowerCase())) return prev;
        showToast(`${nickname} left the room`, 'info');
        addNotification(`${nickname} left ${room.name || 'your lobby'}.`, 'info');
        return prev.filter((p) => String(p.id).toLowerCase() !== String(playerId).toLowerCase());
      });
    });

    const unsubscribeReady = wsService.on('room:player_ready', (updatedData: any) => {
      const roomPlayers = updatedData?.players || updatedData?.participants;
      if (roomPlayers) {
        const mapped = roomPlayers.map((p: any) =>
          mapRoomParticipantToPlayer(p, updatedData.hostId)
        );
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
      setIsStarting(false);
      setShowRulesOverlay(true);
      addNotification(`The game in ${room.name || 'your lobby'} is starting.`, 'success', `game-started-${room.code}`);
      if (startTimeoutRef.current) clearTimeout(startTimeoutRef.current);
      startTimeoutRef.current = setTimeout(() => {
        setShowRulesOverlay(false);
        navigate(`/game/${room.code}`, { replace: true });
      }, 5000);
    });

    const unsubscribeError = wsService.on('room:error', (message: unknown) => {
      setIsStarting(false);
      const errorMessage = typeof message === 'string'
        ? message.replace(/^Error:\s*/, '')
        : 'Unable to start the game. Please try again.';
      showToast(errorMessage, 'error');
      addNotification(errorMessage, 'info');
    });

    const unsubscribeDisbanded = wsService.on('room:disbanded', () => {
      if (startTimeoutRef.current) {
        clearTimeout(startTimeoutRef.current);
        startTimeoutRef.current = null;
      }
      setShowRulesOverlay(false);
      showToast('The room has been canceled by the host.', 'warning');
      addNotification('Your room was canceled by the host.', 'info');
      setRoom(null);
      setPlayers([]);
      navigate('/home');
    });

    return () => {
      if (startTimeoutRef.current) {
        clearTimeout(startTimeoutRef.current);
        startTimeoutRef.current = null;
      }
      if (typeof unsubRoom === 'function') unsubRoom();
      unsubscribeJoin();
      unsubscribeLeave();
      unsubscribeReady();
      unsubscribeStart();
      unsubscribeError();
      unsubscribeDisbanded();
    };
  }, [room?.code, navigate, showToast, addNotification, user?.id]);

  return (
    <RoomContext.Provider
      value={{
        room,
        players,
        isLoading,
        isStarting,
        showRulesOverlay,
        setRoom,
        setPlayers,
        setIsStarting,
      }}
    >
      {children}
      {/* Global Rules Overlay when game starts */}
      {showRulesOverlay && (
        <div className="fixed inset-0 w-screen h-screen bg-[#0a0a0c]/95 backdrop-blur-[15px] z-[9999] flex items-center justify-center animate-[fadeIn_0.3s_ease-out_forwards]">
          <div className="bg-card border border-border rounded-[24px] p-[50px] max-w-[600px] w-[90%] text-center shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] animate-[slideUp_0.4s_ease-out_forwards]">
            <h2 className="text-yellow text-[2rem] font-bold mb-[10px]">Get Ready!</h2>
            <h3 className="text-white text-[1.5rem] font-medium mb-[30px]">Rules of the Game</h3>
            <ul className="text-left list-none p-0 mb-[40px]">
              <li className="text-muted text-[1.2rem] mb-[15px] pl-[30px] relative before:content-['✦'] before:absolute before:left-0 before:text-yellow">
                1 - You <strong className="text-white">can't undo</strong> your answer once submitted.
              </li>
              <li className="text-muted text-[1.2rem] mb-[15px] pl-[30px] relative before:content-['✦'] before:absolute before:left-0 before:text-yellow">
                2 - <strong className="text-white">Think</strong>, <strong className="text-white">Master</strong>, <strong className="text-white">Enjoy!</strong>
              </li>
            </ul>
            <div className="w-[50px] h-[50px] border-[4px] border-[rgba(250,204,21,0.2)] border-t-[4px] border-t-yellow rounded-full mx-auto animate-[spin_1s_linear_infinite]" />
          </div>
        </div>
      )}
    </RoomContext.Provider>
  );
};

export const useRoom = () => {
  const context = useContext(RoomContext);
  if (!context) throw new Error('useRoom must be used within a RoomProvider');
  return context;
};
