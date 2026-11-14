import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Avatar, getGeneratedAvatarUrl } from '@/components/ui/Avatar';

const STATIC_AVATARS = [
  'Felix', 'Aneka', 'Alexander', 'Sophia', 'Liam', 'Mia', 'Noah', 'Zoe', 'Ethan', 'Maya',
].map(getGeneratedAvatarUrl);

interface AvatarSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatarUrl?: string;
  onSelectAvatar: (avatarUrl: string) => Promise<void> | void;
  isLoading?: boolean;
  error?: string;
}

export const AvatarSelectModal: React.FC<AvatarSelectModalProps> = ({
  isOpen,
  onClose,
  currentAvatarUrl = '',
  onSelectAvatar,
  isLoading = false,
  error,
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
        {error && <p role="alert" className="text-red">{error}</p>}
        <div className="grid grid-cols-5 max-[500px]:grid-cols-3 gap-[16px] py-[10px] justify-items-center">
          {STATIC_AVATARS.map((url, idx) => {
            const isSelected = selectedAvatar === url;
            return (
              <Button variant="unstyled" size="custom"
                key={url}
                type="button"
                onClick={() => setSelectedAvatar(url)}
                className={`relative w-[72px] h-[72px] rounded-full p-[3px] border-[2.5px] transition-all cursor-pointer flex items-center justify-center outline-none ${
                  isSelected
                    ? 'border-yellow bg-yellow/20 shadow-[0_0_20px_rgba(250,204,21,0.4)] scale-105'
                    : 'border-white/15 bg-white/5 hover:border-yellow/60 hover:scale-105 hover:bg-white/10'
                }`}
                aria-label={`Select avatar ${idx + 1}`}
                aria-pressed={isSelected}
              >
                <Avatar size="full" borderClassName=""
                  src={url}
                  name={`Avatar ${idx + 1}`}
                />
                {isSelected && (
                  <span className="absolute -top-[3px] -right-[3px] w-[22px] h-[22px] rounded-full bg-yellow text-[#111] font-[900] text-[0.72rem] flex items-center justify-center shadow-md border border-[#111]">
                    ✓
                  </span>
                )}
              </Button>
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
