import React, { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { createPortal } from 'react-dom';

interface ModalBaseProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  className?: string;
  overlayClassName?: string;
}

let openModalCount = 0;
let previousOverflow = '';

// Automatic transitions can omit onClose; normal dialogs must provide it.
export type ModalProps = ModalBaseProps & (
  | { dismissible: false; onClose?: () => void }
  | { dismissible?: true; onClose: () => void }
);

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  dismissible = true,
  title,
  subtitle,
  children,
  maxWidth = '550px',
  className = '',
  overlayClassName = '',
}) => {
  useEffect(() => {
    if (!isOpen) return;
    if (openModalCount++ === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    return () => {
      if (--openModalCount === 0) document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className={`fixed inset-0 bg-black/80 backdrop-blur-[16px] flex items-center justify-center p-[20px] max-[640px]:p-[16px] max-[440px]:p-[10px] z-[9999] overflow-y-auto animate-[fadeIn_0.25s_ease] ${overlayClassName}`}
      onClick={dismissible ? onClose : undefined}
    >
      <div
        className={`w-full my-auto bg-[#141414] border border-border rounded-[24px] max-[640px]:rounded-[20px] max-[440px]:rounded-[16px] p-[32px] max-[640px]:p-[24px] max-[440px]:p-[18px] shadow-[0_25px_80px_rgba(0,0,0,0.6)] animate-[modalAppear_0.3s_cubic-bezier(0.16,1,0.3,1)] max-h-[90vh] max-h-[90dvh] overflow-y-auto outline-none transition-all duration-200 box-border ${className}`}
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between mb-[24px] max-[640px]:mb-[18px] gap-[12px]">
            <div className="flex-1 pr-[8px]">
              {title && (
                <h2
                  className="text-[1.6rem] max-[640px]:text-[1.35rem] max-[440px]:text-[1.2rem] tracking-[-0.04em] text-white mb-[6px] font-bold leading-[1.2]"
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-muted text-[0.88rem] max-[440px]:text-[0.8rem] leading-[1.45]">
                  {subtitle}
                </p>
              )}
            </div>
            {dismissible && (
              <Button variant="icon" size="custom"
                className="w-[36px] h-[36px] min-w-[36px] min-h-[36px] rounded-[10px] border border-border bg-white/5 text-muted cursor-pointer flex text-[1rem] transition-all duration-200 hover:bg-white/10 hover:text-white"
                onClick={onClose}
              >
                ✕
              </Button>
            )}
          </div>
        )}
        <div className="w-full">{children}</div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
};
