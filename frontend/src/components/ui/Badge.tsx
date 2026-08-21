import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'yellow' | 'purple' | 'green' | 'red' | 'outline' | 'eyebrow';
  size?: 'sm' | 'md';
  className?: string;
}

const variantClasses = {
  yellow: 'bg-yellow/15 text-yellow border border-yellow/30',
  purple: 'bg-purple/15 text-purple border border-purple/30',
  green: 'bg-green/15 text-green border border-green/30',
  red: 'bg-red/15 text-red border border-red/30',
  outline: 'bg-white/5 text-muted border border-border',
  eyebrow: 'bg-transparent text-yellow text-[0.75rem] tracking-[0.2em] p-0 border-none'
};

const sizeClasses = {
  sm: 'px-2 py-[3px] text-[0.7rem]',
  md: 'px-3 py-1.5 text-[0.78rem]'
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'yellow',
  size = 'md',
  className = '',
}) => {
  const baseClasses = variant === 'eyebrow' 
    ? 'inline-flex items-center gap-1.5 font-extrabold uppercase'
    : 'inline-flex items-center gap-1.5 font-extrabold rounded-lg uppercase tracking-wider';

  return (
    <span className={`${baseClasses} ${variantClasses[variant]} ${variant !== 'eyebrow' ? sizeClasses[size] : ''} ${className}`}>
      {children}
    </span>
  );
};
