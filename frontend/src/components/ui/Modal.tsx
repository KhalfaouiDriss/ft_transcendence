import React, { useEffect } from 'react';


export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = '550px',
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-[20px] flex items-center justify-center p-[20px] z-[1000] overflow-y-auto animate-[fadeIn_0.25s_ease]" onClick={onClose}>
      <div
        className="w-full my-auto bg-[#141414] border border-border rounded-[24px] p-[32px] shadow-[0_25px_80px_rgba(0,0,0,0.5)] animate-[modalAppear_0.3s_cubic-bezier(0.16,1,0.3,1)] max-h-[90vh] overflow-y-auto"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between mb-[24px]">
            <div>
              {title && <h2 className="text-[1.6rem] tracking-[-0.04em] text-white mb-[6px]">{title}</h2>}
              {subtitle && <p className="text-muted text-[0.88rem]">{subtitle}</p>}
            </div>
            <button
              className="w-[36px] h-[36px] rounded-[10px] border border-border bg-white/5 text-muted cursor-pointer flex items-center justify-center text-[1rem] transition-all duration-200 hover:bg-white/10 hover:text-white"
              onClick={onClose}
              aria-label="Close modal"
            >
              ✕
            </button>
          </div>
        )}
        <div>{children}</div>
      </div>
    </div>
  );
};
