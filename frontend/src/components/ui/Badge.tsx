import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'yellow' | 'purple' | 'green' | 'red' | 'outline' | 'muted' | 'eyebrow';
  size?: 'xs' | 'sm' | 'md' | 'custom';
  shape?: 'rounded' | 'pill';
  uppercase?: boolean;
  bordered?: boolean;
  appearance?: 'soft' | 'subtle' | 'status';
}

const variantClasses = {
  yellow: 'bg-yellow/15 text-yellow border-yellow/30',
  purple: 'bg-purple/15 text-purple border-purple/30',
  green: 'bg-green/15 text-green border-green/30',
  red: 'bg-danger-solid/15 text-red border-red/40',
  outline: 'bg-white/5 text-muted border-border',
  muted: 'bg-zinc-800 text-zinc-400 border-zinc-700',
  eyebrow: 'bg-transparent text-yellow text-[0.75rem] tracking-[0.2em] p-0 border-none'
};

const subtleClasses = {
  yellow: 'bg-yellow/10 text-yellow border-yellow/25',
  purple: 'bg-purple/10 text-purple border-purple/25',
  green: 'bg-green/10 text-green border-green/20',
  red: 'bg-danger-solid/10 text-red border-red/30',
};

const sizeClasses = {
  xs: 'px-2 py-[2px] text-[0.65rem]',
  sm: 'px-2 py-[3px] text-[0.7rem]',
  md: 'px-3 py-1.5 text-[0.78rem]',
  custom: '',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'yellow',
  size = 'md',
  shape = 'rounded',
  uppercase = true,
  bordered = true,
  appearance = 'soft',
  className = '',
  ...props
}) => {
  const isEyebrow = variant === 'eyebrow';
  let colorClasses = variantClasses[variant];
  if (appearance === 'subtle' && variant in subtleClasses) {
    colorClasses = subtleClasses[variant as keyof typeof subtleClasses];
  }
  if (appearance === 'status') {
    if (variant === 'green') colorClasses = 'bg-green/20 text-green border-green/30';
    if (variant === 'red') colorClasses = 'bg-danger-hover text-white border-red/50';
  }
  const classes = [
    'inline-flex items-center gap-1.5 font-extrabold',
    uppercase ? `uppercase ${isEyebrow ? '' : 'tracking-wider'}` : '',
    isEyebrow ? '' : shape === 'pill' ? 'rounded-full' : 'rounded-lg',
    !isEyebrow && bordered ? 'border' : '',
    colorClasses,
    isEyebrow ? '' : sizeClasses[size],
    className,
  ].filter(Boolean).join(' ');

  return (
    <span className={classes} {...props}>
      {children}
    </span>
  );
};
