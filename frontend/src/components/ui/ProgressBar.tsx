import React from 'react';
export interface ProgressBarProps {
  progress: number; // 0 to 100
  label: string;
  valueText?: string;
  role?: 'progressbar' | 'meter';
  color?: 'yellow' | 'purple' | 'green' | 'red' | 'gradient';
  height?: number;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  label,
  valueText,
  role = 'progressbar',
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
      role={role}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-valuetext={valueText}
    >
      <div
        aria-hidden="true"
        className={`h-full rounded-full transition-[width] duration-300 ease-in-out motion-reduce:transition-none ${colorClasses[color]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
