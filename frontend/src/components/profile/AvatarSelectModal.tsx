import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

export const STATIC_AVATARS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Alexander',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Sophia',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Liam',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Mia',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Noah',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Zoe',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Ethan',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Maya',
];

interface AvatarSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatarUrl?: string;
  onSelectAvatar: (avatarUrl: string) => Promise<void> | void;
  isLoading?: boolean;
}

export const AvatarSelectModal: React.FC<AvatarSelectModalProps> = ({
  isOpen,
  onClose,
  currentAvatarUrl = '',
  onSelectAvatar,
  isLoading = false,
}) => {
  const [selectedAvatar, setSelectedAvatar] = useState<string>(currentAvatarUrl);

  useEffect(() => {
    if (isOpen) {
      setSelectedAvatar(currentAvatarUrl);
    }
  }, [isOpen, currentAvatarUrl]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (selectedAvatar) {
      onSelectAvatar(selectedAvatar);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Choose Profile Avatar"
      subtitle="Select one of the 10 official avatars for your account"
      maxWidth="500px"
    >
      <div className="flex flex-col gap-[20px]">
        <div className="grid grid-cols-5 max-[500px]:grid-cols-3 gap-[16px] py-[10px] justify-items-center">
          {STATIC_AVATARS.map((url, idx) => {
            const isSelected = selectedAvatar === url;
            return (
              <button
                key={url}
                type="button"
                onClick={() => setSelectedAvatar(url)}
                className={`relative w-[72px] h-[72px] rounded-full p-[3px] border-[2.5px] transition-all duration-250 cursor-pointer flex items-center justify-center outline-none ${
                  isSelected
                    ? 'border-yellow bg-yellow/20 shadow-[0_0_20px_rgba(250,204,21,0.4)] scale-105'
                    : 'border-white/15 bg-white/5 hover:border-yellow/60 hover:scale-105 hover:bg-white/10'
                }`}
                aria-label={`Select avatar ${idx + 1}`}
              >
                <img
                  src={url}
                  alt={`Avatar ${idx + 1}`}
                  className="w-full h-full object-cover rounded-full"
                />
                {isSelected && (
                  <span className="absolute -top-[3px] -right-[3px] w-[22px] h-[22px] rounded-full bg-yellow text-[#111] font-[900] text-[0.72rem] flex items-center justify-center shadow-md border border-[#111]">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex justify-end gap-[12px] mt-[10px] border-t border-white/10 pt-[16px]">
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
            variant="primary"
            isLoading={isLoading}
            onClick={handleConfirm}
            disabled={!selectedAvatar}
          >
            Save Avatar
          </Button>
        </div>
      </div>
    </Modal>
  );
};
