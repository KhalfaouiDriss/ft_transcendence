import React from 'react';
export interface LoadingSpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  label?: string;
  variant?: 'block' | 'inline';
  tone?: 'yellow' | 'current';
  className?: string;
  spinnerClassName?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  label = 'Loading...',
  variant = 'block',
  tone = 'yellow',
  className = '',
  spinnerClassName = '',
}) => {
  const sizeClasses = {
    xs: 'w-[18px] h-[18px] border-[2px]',
    sm: 'w-[24px] h-[24px] border-[2px]',
    md: 'w-[40px] h-[40px] border-[3px]',
    lg: 'w-[60px] h-[60px] border-[4px]'
  };

  return (
    <span
      className={`${variant === 'inline' ? 'inline-flex items-center gap-[10px]' : 'flex flex-col items-center justify-center p-[40px] gap-[14px]'} ${className}`}
    >
      <span className={`inline-block shrink-0 rounded-full border-solid ${tone === 'current' ? 'border-current border-t-transparent' : 'border-yellow/15 border-t-yellow'} animate-[spin_0.8s_linear_infinite] ${sizeClasses[size]} ${spinnerClassName}`} />
      {label && <span className={variant === 'inline' ? '' : `${tone === 'current' ? '' : 'text-muted'} text-[0.88rem]`}>{label}</span>}
    </span>
  );
};
