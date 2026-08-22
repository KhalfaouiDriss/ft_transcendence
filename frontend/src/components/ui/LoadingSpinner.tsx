import React from 'react';
export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  label = 'Loading...',
}) => {
  const sizeClasses = {
    sm: 'w-[24px] h-[24px] border-[2px]',
    md: 'w-[40px] h-[40px] border-[3px]',
    lg: 'w-[60px] h-[60px] border-[4px]'
  };

  return (
    <div className="flex flex-col items-center justify-center p-[40px] gap-[14px]">
      <div className={`rounded-full border-solid border-yellow/15 border-t-yellow animate-[spin_0.8s_linear_infinite] ${sizeClasses[size]}`} />
      {label && <span className="text-muted text-[0.88rem]">{label}</span>}
    </div>
  );
};
