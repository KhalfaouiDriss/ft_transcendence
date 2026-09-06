import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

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
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    // 1. Save previously focused element to restore upon closure
    previousFocusRef.current = document.activeElement as HTMLElement;
    document.body.style.overflow = 'hidden';

    // 2. Focus first interactive element inside modal (or modal itself)
    const timer = setTimeout(() => {
      if (modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length > 0) {
          focusable[0].focus();
        } else {
          modalRef.current.focus();
        }
      }
    }, 50);

    // 3. Focus trap and Escape key listener
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null); // Ensure visible

        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }

        const firstElement = focusable[0];
        const lastElement = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement || !modalRef.current.contains(document.activeElement)) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement || !modalRef.current.contains(document.activeElement)) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      // Restore focus to original trigger element
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-[16px] flex items-center justify-center p-[20px] max-[640px]:p-[16px] max-[440px]:p-[10px] z-[9999] overflow-y-auto animate-[fadeIn_0.25s_ease]"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="w-full my-auto bg-[#141414] border border-border rounded-[24px] max-[640px]:rounded-[20px] max-[440px]:rounded-[16px] p-[32px] max-[640px]:p-[24px] max-[440px]:p-[18px] shadow-[0_25px_80px_rgba(0,0,0,0.6)] animate-[modalAppear_0.3s_cubic-bezier(0.16,1,0.3,1)] max-h-[90vh] max-h-[90dvh] overflow-y-auto outline-none transition-all duration-200 box-border"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-dialog-title' : undefined}
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between mb-[24px] max-[640px]:mb-[18px] gap-[12px]">
            <div className="flex-1 pr-[8px]">
              {title && (
                <h2
                  id="modal-dialog-title"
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
            <button
              className="w-[36px] h-[36px] min-w-[36px] min-h-[36px] rounded-[10px] border border-border bg-white/5 text-muted cursor-pointer flex items-center justify-center text-[1rem] transition-all duration-200 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-yellow focus-visible:outline-none"
              onClick={onClose}
              aria-label="Close modal"
            >
              ✕
            </button>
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
