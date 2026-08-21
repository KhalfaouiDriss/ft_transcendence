import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'feature' | 'action' | 'primary' | 'rank' | 'podium';
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  hoverable = true,
  className = '',
  ...props
}) => {
  const baseClasses = 'border border-border bg-gradient-to-br from-[rgba(255,255,255,0.085)] to-[rgba(255,255,255,0.025)] backdrop-blur-[20px] relative overflow-hidden transition-all duration-[350ms] ease-in-out';
  const hoverClasses = hoverable ? 'hover:-translate-y-[6px] hover:border-yellow/40 hover:shadow-[0_15px_35px_rgba(0,0,0,0.3)]' : '';

  let variantClasses = '';
  switch (variant) {
    case 'default':
      variantClasses = 'p-[28px] rounded-[22px]';
      break;
    case 'feature':
      variantClasses = 'p-[32px] min-h-[280px] rounded-[22px]';
      break;
    case 'action':
      variantClasses = 'p-[28px] min-h-[185px] rounded-[22px]';
      break;
    case 'primary':
      variantClasses = 'p-[28px] min-h-[185px] rounded-[22px] !bg-gradient-to-br !from-yellow/20 !to-yellow/5 !border-yellow/30';
      break;
    case 'rank':
      variantClasses = 'p-[24px] rounded-[22px] !border-yellow/25 !bg-gradient-to-br !from-yellow/10 !to-white/5';
      break;
    case 'podium':
      variantClasses = 'px-[20px] py-[25px] rounded-t-[24px] rounded-b-[10px]';
      break;
  }

  const classNames = [
    baseClasses,
    variantClasses,
    hoverClasses,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classNames} {...props}>
      {children}
    </div>
  );
};
