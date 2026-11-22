import React from 'react';
export interface ProgressBarProps {
  progress: number; // 0 to 100
  color?: 'yellow' | 'purple' | 'green' | 'red' | 'gradient';
  height?: number;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  color = 'yellow',
  height = 6,
  className = '',
}) => {
  const clamped = Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : 0;

  const colorClasses = {
    yellow: 'bg-yellow',
    purple: 'bg-purple',
    green: 'bg-green',
    red: 'bg-red',
    gradient: 'bg-[linear-gradient(90deg,var(--yellow),var(--purple))]',
  };

  return (
    <div
      className={`w-full rounded-full bg-white/10 overflow-hidden relative ${className}`}
      style={{ height }}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ease-in-out ${colorClasses[color]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
