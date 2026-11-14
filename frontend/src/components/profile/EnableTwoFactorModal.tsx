import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

interface EnableTwoFactorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerify: (code: string) => void;
  isLoading?: boolean;
  error?: string;
}

export const EnableTwoFactorModal: React.FC<EnableTwoFactorModalProps> = ({
  isOpen,
  onClose,
  onVerify,
  isLoading = false,
  error,
}) => {
  const { generate2FASecret } = useAuth();
  const { showToast } = useToast();
  const [code, setCode] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [isGenerating, setIsGenerating] = useState(true);
  const [isQrLoading, setIsQrLoading] = useState(true);
  const [qrError, setQrError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCode('');
      const fetchSecret = async () => {
        try {
          setIsGenerating(true);
          setIsQrLoading(true);
          setQrError(false);
          setQrUrl('');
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
      <div className="flex flex-col gap-[20px]">
        <p className="text-muted text-[0.95rem] leading-[1.5]">
          1. Scan the QR code below with your authenticator app (Google Authenticator, Authy, etc.):
        </p>
        
        <div className="flex justify-center py-[10px]">
          <div className="bg-white p-[12px] rounded-[12px] flex items-center justify-center shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
            {(isGenerating || isQrLoading) && !qrError && (
              <LoadingSpinner tone="current" className="text-[#666]" label="Loading QR code..." />
            )}
            {!isGenerating && qrUrl && !qrError && (
              <img
                src={qrUrl}
                alt="2FA QR Code"
                className={`w-[150px] h-[150px] ${isQrLoading ? 'hidden' : 'block'}`}
                onLoad={() => setIsQrLoading(false)}
                onError={() => { setIsQrLoading(false); setQrError(true); }}
              />
            )}
            {qrError && <p role="status" className="text-[#666] text-[0.85rem]">QR code unavailable. Use the manual key below.</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-[10px] text-[0.85rem]">
          <span className="text-muted">Manual key:</span>
          <span className="min-w-0 break-all bg-indigo-500/10 text-indigo-300 px-[10px] py-[4px] rounded-[6px] font-mono font-medium tracking-[0.5px]">
            {isGenerating ? '...' : manualKey}
          </span>
        </div>

        <p className="text-muted text-[0.95rem] leading-[1.5]">
          2. Enter the 6-digit verification code from your app to confirm setup:
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-[20px] mt-[10px]">
          <Input
            label="6-Digit Verification Code"
            type="text"
            id="twoFactorCode"
            error={error}
            autoComplete="one-time-code"
            inputMode="numeric"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />
          
          <div className="flex justify-end gap-[12px] mt-[10px]">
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
