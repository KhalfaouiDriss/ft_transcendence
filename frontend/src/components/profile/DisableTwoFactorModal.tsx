import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

interface DisableTwoFactorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (code: string) => void;
  isLoading?: boolean;
  error?: string;
}

export const DisableTwoFactorModal: React.FC<DisableTwoFactorModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  error,
}) => {
  const [code, setCode] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length === 6) {
      onConfirm(code.trim());
    }
  };

  // Reset code when modal closes
  const handleClose = () => {
    setCode('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Disable Two-Factor Authentication"
      maxWidth="440px"
    >
      <div className="flex flex-col gap-[20px]">
        <p className="text-muted text-[0.95rem] leading-[1.5]">
          Are you sure you want to disable Two-Factor Authentication? This will reduce the security of your account.
        </p>
        <p className="text-muted text-[0.95rem] leading-[1.5]">
          To proceed, please enter the 6-digit code from your authenticator app.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-[20px] mt-[10px]">
          <Input
            label="6-Digit Verification Code"
            type="text"
            id="disableTwoFactorCode"
            error={error}
            autoComplete="one-time-code"
            inputMode="numeric"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />
          
          <div className="flex justify-end gap-[12px] mt-[10px]">
            <Button type="button" variant="ghost" onClick={handleClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="danger" 
              isLoading={isLoading} 
              disabled={code.length !== 6}
            >
              Disable 2FA
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
