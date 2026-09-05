import React, { useState } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  isPasswordToggleable?: boolean;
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
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
    const inputType = isPasswordToggleable ? (showPassword ? 'text' : 'password') : type;
    const errorId = inputId ? `${inputId}-error` : undefined;
    const helperId = inputId ? `${inputId}-helper` : undefined;

    return (
      <div className={`mb-[18px] w-full ${className}`}>
        {label && (
          <label htmlFor={inputId} className="block text-[0.82rem] font-semibold text-zinc-300 mb-[8px]">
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
            ref={ref}
            id={inputId}
            type={inputType}
            aria-invalid={!!error}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            className={`w-full h-[48px] px-[15px] rounded-[11px] border border-border outline-none bg-black/25 text-white text-[0.9rem] font-sans transition-all duration-250 ease-in-out placeholder:text-zinc-500 focus:border-yellow focus:shadow-[0_0_0_3px_rgba(250,204,21,0.1)] focus-visible:ring-2 focus-visible:ring-yellow focus-visible:outline-none ${
              leftIcon ? 'pl-[42px]' : ''
            } ${isPasswordToggleable ? 'pr-[65px]' : ''} ${error ? '!border-red shadow-[0_0_0_3px_rgba(239,68,68,0.1)]' : ''}`}
            {...props}
          />
          {isPasswordToggleable && (
            <button
              type="button"
              className="absolute right-[14px] top-1/2 -translate-y-1/2 border-none bg-transparent text-muted cursor-pointer text-[0.8rem] font-semibold transition-colors duration-200 hover:text-yellow focus-visible:ring-2 focus-visible:ring-yellow focus-visible:rounded-[4px] focus:outline-none"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          )}
        </div>
        {error && (
          <span id={errorId} role="alert" className="block mt-[6px] text-[0.78rem] text-red font-medium">
            {error}
          </span>
        )}
        {!error && helperText && (
          <span id={helperId} className="block mt-[6px] text-[0.78rem] text-muted">
            {helperText}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
