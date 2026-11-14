import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface LeaveGameModalProps {
  isOpen: boolean;
  isLeaving: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const LeaveGameModal: React.FC<LeaveGameModalProps> = ({ isOpen, isLeaving, error, onCancel, onConfirm }) => (
  <Modal isOpen={isOpen} onClose={onCancel} dismissible={!isLeaving}
    title="Leave Game?" subtitle="Are you sure you want to exit the match?" maxWidth="480px">
    <div className="flex flex-col gap-[20px] pt-[10px]">
      <div className="p-[16px] rounded-[16px] bg-red/10 border border-red/30 text-white text-[0.9rem] leading-[1.5]">
        <strong className="block text-red font-bold mb-[4px] text-[0.95rem]">⚠️ Match Forfeiture Notice</strong>
        Leaving now means this game <strong>will not count for you</strong>. Your score will be forfeited, and other players will see that you have left the match.
      </div>
      <p className="text-muted text-[0.88rem] leading-[1.5]">Leave the match and continue to your destination, or stay and keep playing?</p>
      {error && <p role="alert" className="text-red text-[0.9rem]">{error} You are still in the game. Retry or choose Stay in Game.</p>}
      <div className="flex items-center justify-end gap-[12px] mt-[10px] max-[500px]:flex-col-reverse">
        <Button variant="secondary" size="md" fullWidth onClick={onCancel} disabled={isLeaving}>Stay in Game</Button>
        <Button variant="primary" size="md" fullWidth onClick={onConfirm} isLoading={isLeaving}
          className="!bg-red hover:!bg-red/90 !text-[#111] !shadow-[0_0_20px_rgba(239,68,68,0.35)]">Leave Game</Button>
      </div>
    </div>
  </Modal>
);
