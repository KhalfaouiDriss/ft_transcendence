import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import './JoinPrivateRoomModal.css';

interface JoinPrivateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoinRoom: (code: string) => void;
}

export const JoinPrivateRoomModal: React.FC<JoinPrivateRoomModalProps> = ({
  isOpen,
  onClose,
  onJoinRoom,
}) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();

    if (!cleanCode) {
      setError('Please enter a room code');
      return;
    }

    if (cleanCode.length < 4) {
      setError('Room code must be at least 4 characters');
      return;
    }

    setError('');
    onJoinRoom(cleanCode);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Join Private Room"
      subtitle="Enter the room code provided by the game host"
      maxWidth="450px"
    >
      <form onSubmit={handleSubmit} className="join-room-form">
        <Input
          label="Room Code"
          placeholder="e.g. QUIZ-8492"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setError('');
          }}
          error={error}
          required
        />

        <div className="modal-actions">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Join Room →
          </Button>
        </div>
      </form>
    </Modal>
  );
};
