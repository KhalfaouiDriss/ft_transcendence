import React from 'react';
import { FieldFeedback, type FieldFeedbackProps } from './FieldFeedback';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>, FieldFeedbackProps {
  label?: React.ReactNode;
  inputClassName?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(({
  id, label, error, helperText, className = '', inputClassName = '',
  ...props
}, ref) => {
  const generatedId = React.useId();
  const fieldId = id ?? `field-${generatedId}`;
  return (
    <div className={className}>
      <div className="flex gap-[10px] items-start text-muted text-[0.8rem] leading-[1.4]">
        <input {...props} ref={ref} type="checkbox" id={fieldId}
          className={`mt-[2px] accent-yellow cursor-pointer focus-visible:ring-2 focus-visible:ring-yellow disabled:cursor-not-allowed ${inputClassName}`} />
        {label && <label htmlFor={fieldId}>{label}</label>}
      </div>
      <FieldFeedback error={error} helperText={helperText} />
    </div>
  );
});
Checkbox.displayName = 'Checkbox';
