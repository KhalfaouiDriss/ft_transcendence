import React from 'react';
import { LoadingSpinner } from './LoadingSpinner';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'oauth' | 'icon' | 'text' | 'unstyled';
  size?: 'sm' | 'md' | 'lg' | 'custom';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const variantClasses = {
  primary: 'bg-yellow text-[#111] shadow-[0_0_30px_rgba(250,204,21,0.18)] hover:bg-yellow-light hover:-translate-y-[3px] hover:shadow-[0_12px_30px_rgba(250,204,21,0.3)]',
  secondary: 'text-white border-border bg-white/5 backdrop-blur hover:bg-white/10 hover:border-yellow/30 hover:-translate-y-[3px]',
  outline: 'text-yellow border-yellow/40 bg-transparent hover:bg-yellow/10 hover:-translate-y-[2px]',
  ghost: 'text-muted bg-transparent hover:text-white hover:bg-white/5',
  danger: 'bg-danger-solid text-white border-danger-solid hover:bg-danger-hover hover:border-danger-hover hover:-translate-y-[2px] active:bg-red-800',
  oauth: 'bg-white/5 text-white border-border font-bold hover:bg-white/10 hover:border-yellow/40 hover:-translate-y-[2px]',
  icon: 'inline-flex items-center justify-center',
  text: 'bg-transparent border-none',
  unstyled: '',
};

const sizeClasses = {
  sm: 'px-[14px] py-[8px] text-[0.82rem] rounded-[9px]',
  md: 'px-[22px] py-[13px] text-[0.95rem] rounded-[11px]',
  lg: 'px-[30px] py-[16px] text-[1.05rem] rounded-[14px]',
  custom: '',
};

// Links share button styling without nesting interactive elements.
export function buttonClassName({ variant = 'primary', size = 'md', fullWidth = false, className = '' }:
  Pick<ButtonProps, 'variant' | 'size' | 'fullWidth' | 'className'> = {}) {
  const isMinimal = variant === 'unstyled' || variant === 'icon' || variant === 'text';
  const focus = 'focus-visible:ring-2 focus-visible:ring-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] focus-visible:outline-none disabled:cursor-not-allowed disabled:!transform-none disabled:!shadow-none';
  const base = isMinimal ? focus : `font-sans no-underline font-bold transition-all duration-[250ms] ease-in-out inline-flex items-center justify-center gap-[10px] cursor-pointer border border-transparent select-none whitespace-normal text-center disabled:opacity-60 ${focus}`;
  return [base, variantClasses[variant], sizeClasses[size], fullWidth ? 'w-full' : '', className].filter(Boolean).join(' ');
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className = '',
  disabled,
  type = 'button',
  ...props
}) => {
  const isMinimal = variant === 'unstyled' || variant === 'icon' || variant === 'text';
  const classNames = buttonClassName({ variant, size, fullWidth, className });

  return (
    <button
      type={type}
      className={classNames}
      disabled={disabled || isLoading}
      aria-busy={isLoading ? 'true' : undefined}
      {...props}
    >
      {isLoading ? (
        <><LoadingSpinner size="xs" variant="inline" tone="current" label="" decorative /><span className="sr-only">{children}</span></>
      ) : (
        <>
          {leftIcon && <span aria-hidden="true">{leftIcon}</span>}
          {isMinimal ? children : <span>{children}</span>}
          {rightIcon && <span aria-hidden="true">{rightIcon}</span>}
        </>
      )}
    </button>
  );
};
