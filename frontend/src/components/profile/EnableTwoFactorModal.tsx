import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import './EnableTwoFactorModal.css';

interface EnableTwoFactorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerify: (code: string) => void;
  isLoading?: boolean;
}

export const EnableTwoFactorModal: React.FC<EnableTwoFactorModalProps> = ({
  isOpen,
  onClose,
  onVerify,
  isLoading = false,
}) => {
  const [code, setCode] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length === 6) {
      onVerify(code.trim());
    }
  };

  // Using a dummy placeholder for UI testing purposes since backend isn't integrated yet.
  const dummyManualKey = 'UUKTWHRLHCB4T4LJ3C2IX62TUUWKJLHR';
  const dummyQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=otpauth://totp/Aitquiz:User?secret=${dummyManualKey}&issuer=Aitquiz`;

  return (
    <div className="two-factor-modal-overlay">
      <div className="two-factor-modal-content">
        <div className="two-factor-modal-header">
          <h2>Enable Two-Factor Authentication</h2>
          <button className="two-factor-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <div className="two-factor-modal-body">
          <p className="two-factor-step-text">
            1. Scan the QR code below with your authenticator app (Google Authenticator, Authy, etc.):
          </p>
          
          <div className="two-factor-qr-container">
            <div className="two-factor-qr-wrapper">
              <img src={dummyQrUrl} alt="2FA QR Code" />
            </div>
          </div>

          <div className="two-factor-manual-key">
            <span className="manual-key-label">Manual key:</span>
            <span className="manual-key-value">{dummyManualKey}</span>
          </div>

          <p className="two-factor-step-text">
            2. Enter the 6-digit verification code from your app to confirm setup:
          </p>

          <form onSubmit={handleSubmit} className="two-factor-form">
            <Input
              label="6-Digit Verification Code"
              type="text"
              id="twoFactorCode"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
            />
            
            <div className="two-factor-modal-actions">
              <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={isLoading} disabled={code.length !== 6}>
                Verify & Enable 2FA
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
