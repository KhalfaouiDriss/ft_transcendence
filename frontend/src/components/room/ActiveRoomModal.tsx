import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { RoomService } from '@/services/room.service';
import { QuizRoom } from '@/types';
import { useToast } from '@/components/ui/Toast';
import { getApiErrorMessage } from '@/services/api';

export const ActiveRoomModal: React.FC = () => {
  const [activeRoom, setActiveRoom] = useState<QuizRoom | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  useEffect(() => {
    // Prevent showing modal if we are already in the specific room or game
    if (location.pathname.startsWith('/lobby') || location.pathname.startsWith('/game')) {
      return;
    }

    RoomService.getActiveRoom()
      .then((room) => {
        if (room) {
          setActiveRoom(room);
          setIsOpen(true);
        }
      })
      .catch((err) => {
        // No active room or error occurred
      });
  }, [location.pathname]);

  const handleRejoin = () => {
    if (!activeRoom || !activeRoom.code) return;
    setIsOpen(false);
    if (activeRoom.status === 'waiting') {
      navigate(`/lobby/${activeRoom.code}`);
    } else {
      navigate(`/game/${activeRoom.code}`);
    }
  };

  const handleLeave = async () => {
    if (!activeRoom || !activeRoom.code) return;
    try {
      setIsLoading(true);
      await RoomService.leaveRoom(activeRoom.code);
      setIsOpen(false);
      setActiveRoom(null);
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error, 'Failed to leave room'), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !activeRoom) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {}} // empty function to prevent clicking outside to close
      title="Active Game Detected"
      subtitle={`You are currently in an active game (Room: ${activeRoom.code}). What would you like to do?`}
      maxWidth="400px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px' }}>
        <Button variant="primary" onClick={handleRejoin} disabled={isLoading}>
          Rejoin Game
        </Button>
        <Button variant="danger" onClick={handleLeave} disabled={isLoading}>
          Leave Game
        </Button>
      </div>
    </Modal>
  );
};
