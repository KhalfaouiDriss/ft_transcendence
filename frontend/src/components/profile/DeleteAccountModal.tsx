import React from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
}) => {
  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete Account"
      maxWidth="460px"
    >
      <div className="flex flex-col gap-[20px]">
        <div className="flex items-center gap-[14px] p-[16px] rounded-[14px] bg-red-500/10 border border-red-500/20">
          <div className="w-[42px] h-[42px] rounded-[12px] bg-red-500/20 text-red-500 flex items-center justify-center text-[1.4rem] shrink-0">
            ⚠️
          </div>
          <div>
            <h3 className="text-[0.95rem] font-[850] text-red-500 m-0">Permanent Action</h3>
            <p className="text-muted text-[0.75rem] m-0 mt-[2px]">
              This action cannot be reversed once confirmed.
            </p>
          </div>
        </div>

        <p className="text-muted m-0 text-[0.9rem] leading-[1.6]">
          Are you sure you want to permanently delete your Aitquiz account? All your statistics, ranking history, achievements, and account details will be permanently erased.
        </p>

        <div className="flex justify-end gap-[12px] mt-[10px]">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={isLoading}
            onClick={onConfirm}
          >
            Delete Account
          </Button>
        </div>
      </div>
    </Modal>
  );
};
