import React from 'react';
import { Button } from './Button';
export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = '🔍',
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-[48px_24px] text-center rounded-[20px] border border-dashed border-border bg-white/5">
      <div className="text-[2.5rem] mb-[16px]">{icon}</div>
      <h3 className="text-[1.2rem] font-[700] text-white mb-[8px]">{title}</h3>
      {description && <p className="max-w-[400px] text-[0.88rem] text-muted leading-[1.6] mb-[20px]">{description}</p>}
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
