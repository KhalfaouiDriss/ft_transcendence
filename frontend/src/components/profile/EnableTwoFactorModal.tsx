import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';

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
  const { generate2FASecret } = useAuth();
  const { showToast } = useToast();
  const [code, setCode] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCode('');
      const fetchSecret = async () => {
        try {
          setIsGenerating(true);
          const data = await generate2FASecret();
          // The backend returns an otpauth:// URI, which we need to convert into a QR code image URL
          const qrImage = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(data.qrCodeUri)}`;
          setQrUrl(qrImage);
          setManualKey(data.secret);
        } catch (error: any) {
          showToast(error.message || 'Failed to generate 2FA secret', 'error');
          onClose();
        } finally {
          setIsGenerating(false);
        }
      };
      fetchSecret();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length === 6) {
      onVerify(code.trim());
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Enable Two-Factor Authentication"
      maxWidth="440px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem', lineHeight: 1.5 }}>
          1. Scan the QR code below with your authenticator app (Google Authenticator, Authy, etc.):
        </p>
        
        <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0' }}>
          <div style={{ background: '#ffffff', padding: '12px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)' }}>
            {isGenerating ? (
              <div style={{ padding: '50px', color: '#666' }}>Loading QR Code...</div>
            ) : (
              <img src={qrUrl} alt="2FA QR Code" style={{ width: '150px', height: '150px', display: 'block' }} />
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', fontSize: '0.85rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Manual key:</span>
          <span style={{ background: 'rgba(99, 102, 241, 0.1)', color: '#818cf8', padding: '4px 10px', borderRadius: '6px', fontFamily: 'monospace', fontWeight: 500, letterSpacing: '0.5px' }}>
            {isGenerating ? '...' : manualKey}
          </span>
        </div>

        <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem', lineHeight: 1.5 }}>
          2. Enter the 6-digit verification code from your app to confirm setup:
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '10px' }}>
          <Input
            label="6-Digit Verification Code"
            type="text"
            id="twoFactorCode"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />
          
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
            <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading} disabled={code.length !== 6}>
              Verify & Enable 2FA
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
