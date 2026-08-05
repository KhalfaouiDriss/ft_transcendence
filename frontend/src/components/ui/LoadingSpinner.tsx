import React from 'react';
import './LoadingSpinner.css';

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  label = 'Loading...',
}) => {
  return (
    <div className="spinner-container">
      <div className={`spinner spinner-${size}`} />
      {label && <span className="spinner-label">{label}</span>}
    </div>
  );
};
