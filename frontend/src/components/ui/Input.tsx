import React, { useState } from 'react';
import './Input.css';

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

    return (
      <div className={`form-group ${error ? 'has-error' : ''} ${className}`}>
        {label && <label htmlFor={inputId}>{label}</label>}
        <div className="input-wrapper">
          {leftIcon && <span className="input-left-icon">{leftIcon}</span>}
          <input
            ref={ref}
            id={inputId}
            type={inputType}
            className={`form-input ${leftIcon ? 'has-left-icon' : ''} ${isPasswordToggleable ? 'has-right-toggle' : ''}`}
            {...props}
          />
          {isPasswordToggleable && (
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              tabIndex={-1}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          )}
        </div>
        {error && <span className="input-error-msg">{error}</span>}
        {!error && helperText && <span className="input-helper-text">{helperText}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
