import React, { createContext, useContext, useState, useCallback } from 'react';
import { Button } from '@/components/ui/Button';
export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastMessage['type']) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [expanded, setExpanded] = useState(true);
  // Dismissing history must not announce an older message again.
  const [announcement, setAnnouncement] = useState('');

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setAnnouncement(`${type}: ${message}`);
    setToasts((prev) => {
      return [...prev, { id, type, message }];
    });
  }, []);

  const removeToast = useCallback((id: string, trigger: HTMLButtonElement) => {
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-toast-dismiss]'));
    const index = buttons.indexOf(trigger);
    const target = buttons[index + 1] ?? buttons[index - 1] ?? document.getElementById('main-content');
    setToasts((prev) => prev.filter((t) => t.id !== id));
    requestAnimationFrame(() => { if (target?.isConnected && !target.closest('[inert]')) target.focus(); });
  }, []);

  const typeStyles = {
    info: { border: 'border-yellow/40', iconText: 'text-yellow' },
    success: { border: 'border-green/40', iconText: 'text-green' },
    warning: { border: 'border-yellow-dark/40', iconText: 'text-yellow-dark' },
    error: { border: 'border-red/40', iconText: 'text-red' }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
      <section aria-label="Notifications"
        className="fixed bottom-[16px] right-[16px] max-[480px]:left-[16px] flex flex-col gap-[10px] z-[2000] pointer-events-none max-w-[calc(100vw-32px)]">
        {toasts.length > 0 && <Button variant="secondary" size="sm" aria-expanded={expanded} aria-controls="toast-notifications"
          className="pointer-events-auto self-end !bg-dark-card" onClick={() => setExpanded(value => !value)}>
          {expanded ? 'Hide notifications' : 'Show notifications'} ({toasts.length})
        </Button>}
        <div id="toast-notifications" role="log" aria-label="Notification history" aria-live="off" hidden={!expanded}
          className={`${expanded ? 'flex' : 'hidden'} flex-col gap-[10px] max-h-[40dvh] overflow-y-auto`}>
        {toasts.map((toast) => {
          const style = typeStyles[toast.type];
          return (
            <div key={toast.id} className={`pointer-events-auto shrink-0 w-full max-w-[420px] p-[14px_18px] rounded-[14px] border bg-[#141414]/95 backdrop-blur-[20px] text-white flex items-center gap-[12px] shadow-[0_10px_30px_rgba(0,0,0,0.4)] ${style.border}`}>
              <span aria-hidden="true" className={`font-[900] text-[1rem] ${style.iconText}`}>
                {toast.type === 'success' && '✓'}
                {toast.type === 'error' && '✕'}
                {toast.type === 'warning' && '⚠'}
                {toast.type === 'info' && 'ℹ'}
              </span>
              <span className="flex-1 min-w-0 break-words text-[0.88rem] leading-[1.4]">{toast.message}</span>
              <Button variant="icon" size="custom" data-toast-dismiss aria-label={`Dismiss notification: ${toast.message}`} className="bg-transparent border-none text-muted cursor-pointer text-[0.8rem] p-[8px] hover:text-white transition-colors" onClick={(event) => removeToast(toast.id, event.currentTarget)}>
                ✕
              </Button>
            </div>
          );
        })}
        </div>
      </section>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};
