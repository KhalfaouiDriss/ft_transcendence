import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useFieldAccessibility } from './useFieldAccessibility';
import { FieldFeedback } from './FieldFeedback';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  isPasswordToggleable?: boolean;
  variant?: 'default' | 'compact';
  wrapperClassName?: string;
  inputClassName?: string;
  labelClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      isPasswordToggleable = false,
      type = 'text',
      id,
      className = '',
      variant = 'default',
      wrapperClassName = '',
      inputClassName = '',
      labelClassName = '',
      'aria-describedby': describedBy,
      'aria-invalid': ariaInvalid,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const { fieldId: inputId, errorId, helperId, describedBy: mergedDescription } =
      useFieldAccessibility({ id, error, helperText, describedBy });
    const inputType = isPasswordToggleable ? (showPassword ? 'text' : 'password') : type;
    const fieldClasses = variant === 'compact'
      ? 'w-full p-[13px_14px] rounded-[10px] border border-border bg-black/25 text-text text-[0.78rem] transition-colors duration-200 focus:border-yellow disabled:border-white/10 disabled:bg-black/40 disabled:text-muted/80 disabled:cursor-not-allowed'
      : 'w-full h-[48px] px-[15px] rounded-[11px] border border-border bg-black/25 text-white text-[0.9rem] font-sans transition-all duration-250 ease-in-out placeholder:text-zinc-500 focus:border-yellow focus:shadow-[0_0_0_3px_rgba(250,204,21,0.1)]';

    return (
      <div className={`w-full ${variant === 'default' ? 'mb-[18px]' : ''} ${className} ${wrapperClassName}`}>
        {label && (
          <label htmlFor={inputId} className={`block text-[0.82rem] font-semibold text-zinc-300 mb-[8px] ${labelClassName}`}>
            {label}
          </label>
        )}
        <div className="relative w-full">
          {leftIcon && (
            <span className="absolute left-[14px] top-1/2 -translate-y-1/2 text-muted flex items-center pointer-events-none" aria-hidden="true">
              {leftIcon}
            </span>
          )}
          <input
            {...props}
            ref={ref}
            id={inputId}
            type={inputType}
            aria-invalid={error ? true : ariaInvalid}
            aria-describedby={mergedDescription}
            className={`${fieldClasses} outline-none focus-visible:ring-2 focus-visible:ring-yellow focus-visible:outline-none ${
              leftIcon ? '!pl-[42px]' : ''
            } ${isPasswordToggleable ? '!pr-[65px]' : ''} ${error ? '!border-red shadow-[0_0_0_3px_rgba(239,68,68,0.1)]' : ''} ${inputClassName}`}
          />
          {isPasswordToggleable && (
            <Button variant="text" size="custom"
              type="button"
              disabled={props.disabled}
              className="absolute right-[14px] top-1/2 -translate-y-1/2 border-none bg-transparent text-muted cursor-pointer text-[0.8rem] font-semibold transition-colors duration-200 hover:text-yellow focus-visible:ring-2 focus-visible:ring-yellow focus-visible:rounded-[4px] focus:outline-none"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? 'Hide' : 'Show'}
            </Button>
          )}
        </div>
        <FieldFeedback error={error} helperText={helperText} errorId={errorId} helperId={helperId} />
      </div>
    );
  }
);

Input.displayName = 'Input';
