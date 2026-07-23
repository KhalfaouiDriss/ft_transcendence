import React from 'react';
import './ProgressBar.css';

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

  return (
    <div className={`progress-track ${className}`} style={{ height }}>
      <div
        className={`progress-fill progress-fill-${color}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
