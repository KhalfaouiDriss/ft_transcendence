import React from 'react';
import { Button } from './Button';

type CardElement = 'div' | 'section' | 'article' | 'aside' | 'button';

interface CardOptions<T extends CardElement> {
  as?: T;
  variant?: 'default' | 'feature' | 'action' | 'primary' | 'rank' | 'podium' | 'panel' | 'metric' | 'settings' | 'plain';
  hoverable?: boolean;
}

export type CardProps<T extends CardElement = 'div'> = CardOptions<T> &
  Omit<React.ComponentPropsWithoutRef<T>, keyof CardOptions<T>>;

export function Card<T extends CardElement = 'div'>({
  children,
  as,
  variant = 'default',
  hoverable = true,
  className = '',
  ...props
}: CardProps<T>) {
  const Component: React.ElementType = as ?? 'div';
  const isPanel = variant === 'panel' || variant === 'metric' || variant === 'settings';
  // Plain surfaces retain their caller's layout and state styling. Panels avoid
  // overflow clipping so chart tooltips and focus rings remain visible.
  const baseClasses = variant === 'plain'
    ? 'border border-border'
    : isPanel
      ? 'border border-border bg-white/5 backdrop-blur-[15px]'
      : 'border border-border bg-gradient-to-br from-[rgba(255,255,255,0.085)] to-[rgba(255,255,255,0.025)] backdrop-blur-[20px] relative overflow-hidden transition-all duration-[350ms] ease-in-out';
  const hoverClasses = hoverable ? 'hover:-translate-y-[6px] hover:border-yellow/40 hover:shadow-[0_15px_35px_rgba(0,0,0,0.3)]' : '';

  let variantClasses = '';
  switch (variant) {
    case 'panel':
      variantClasses = 'p-[24px] rounded-[20px]';
      break;
    case 'metric':
      variantClasses = 'p-[20px] rounded-[17px]';
      break;
    case 'settings':
      variantClasses = 'p-[25px] rounded-[20px]';
      break;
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

  if (as === 'button') {
    // The runtime tag narrows to a button; TypeScript cannot narrow generic T.
    const buttonProps = props as React.ButtonHTMLAttributes<HTMLButtonElement>;
    return React.createElement(Button, { ...buttonProps, variant: 'unstyled', size: 'custom', className: classNames }, children);
  }
  return React.createElement(Component, { ...props, className: classNames }, children);
}
