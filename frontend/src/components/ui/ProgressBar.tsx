import React from 'react';
export interface ProgressBarProps {
  progress: number; // 0 to 100
  color?: 'yellow' | 'purple' | 'green' | 'red';
  height?: number;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  color = 'yellow',
  height = 6,
  className = '',
}) => {
  const clamped = Math.min(100, Math.max(0, progress));

  const colorClasses = {
    yellow: 'bg-yellow',
    purple: 'bg-purple',
    green: 'bg-green',
    red: 'bg-red'
  };

  return (
    <div className={`w-full rounded-full bg-white/10 overflow-hidden relative ${className}`} style={{ height }}>
      <div
        className={`h-full rounded-full transition-[width] duration-300 ease-in-out ${colorClasses[color]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
