import React, { useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { createPortal } from 'react-dom';
import { isolateModal, isTopModal } from './modalIsolation';

interface ModalBaseProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  className?: string;
  overlayClassName?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
}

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
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const subtitleId = useId();

  // Inline callbacks must not restart the focus/scroll lifecycle on re-renders.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const layer = modalRef.current?.parentElement;
    if (!layer) return;

    // 1. Save previously focused element to restore upon closure
    previousFocusRef.current = document.activeElement as HTMLElement;
    const releaseIsolation = isolateModal(layer);

    const getFocusableElements = () => Array.from(
      modalRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]'
      ) ?? []
    ).filter((el) => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') && el.getClientRects().length > 0);

    // 2. Focus first interactive element inside modal (or modal itself)
    const timer = setTimeout(() => {
      if (modalRef.current && isTopModal(layer)) {
        const focusable = getFocusableElements();
        if (focusable.length > 0) {
          focusable[0].focus();
        } else {
          modalRef.current.focus();
        }
      }
    }, 50);

    // 3. Focus trap and Escape key listener
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isTopModal(layer)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (dismissible) onCloseRef.current?.();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = getFocusableElements();

        if (focusable.length === 0) {
          e.preventDefault();
          modalRef.current.focus();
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

    const containFocus = (event: FocusEvent) => {
      if (isTopModal(layer) && !modalRef.current?.contains(event.target as Node)) {
        (getFocusableElements()[0] ?? modalRef.current)?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', containFocus);

    return () => {
      clearTimeout(timer);
      releaseIsolation();
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', containFocus);
      // Restore focus to original trigger element
      if (previousFocusRef.current?.isConnected && !previousFocusRef.current.closest('[inert]')) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, dismissible]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className={`fixed inset-0 bg-black/80 backdrop-blur-[16px] flex items-center justify-center p-[20px] max-[640px]:p-[16px] max-[440px]:p-[10px] z-[9999] overflow-y-auto animate-[fadeIn_0.25s_ease] ${overlayClassName}`}
      onClick={dismissible ? onClose : undefined}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={`w-full my-auto bg-[#141414] border border-border rounded-[24px] max-[640px]:rounded-[20px] max-[440px]:rounded-[16px] p-[32px] max-[640px]:p-[24px] max-[440px]:p-[18px] shadow-[0_25px_80px_rgba(0,0,0,0.6)] animate-[modalAppear_0.3s_cubic-bezier(0.16,1,0.3,1)] max-h-[90vh] max-h-[90dvh] overflow-y-auto outline-none transition-all duration-200 box-border ${className}`}
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy ?? (title ? titleId : undefined)}
        aria-describedby={describedBy ?? (subtitle ? subtitleId : undefined)}
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between mb-[24px] max-[640px]:mb-[18px] gap-[12px]">
            <div className="flex-1 pr-[8px]">
              {title && (
                <h2
                  id={titleId}
                  className="text-[1.6rem] max-[640px]:text-[1.35rem] max-[440px]:text-[1.2rem] tracking-[-0.04em] text-white mb-[6px] font-bold leading-[1.2]"
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p id={subtitleId} className="text-muted text-[0.88rem] max-[440px]:text-[0.8rem] leading-[1.45]">
                  {subtitle}
                </p>
              )}
            </div>
            {dismissible && (
              <Button variant="icon" size="custom"
                className="w-[36px] h-[36px] min-w-[36px] min-h-[36px] rounded-[10px] border border-border bg-white/5 text-muted cursor-pointer flex text-[1rem] transition-all duration-200 hover:bg-white/10 hover:text-white"
                onClick={onClose}
                aria-label="Close modal"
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
