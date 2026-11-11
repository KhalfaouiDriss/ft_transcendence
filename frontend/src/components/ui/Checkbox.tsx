import React from 'react';
import { useFieldAccessibility, type FieldFeedbackProps } from './useFieldAccessibility';
import { FieldFeedback } from './FieldFeedback';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>, FieldFeedbackProps {
  label?: React.ReactNode;
  inputClassName?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(({
  id, label, error, helperText, className = '', inputClassName = '',
  'aria-describedby': describedBy, 'aria-invalid': ariaInvalid, ...props
}, ref) => {
  const field = useFieldAccessibility({ id, error, helperText, describedBy });
  return (
    <div className={className}>
      <div className="flex gap-[10px] items-start text-muted text-[0.8rem] leading-[1.4]">
        <input {...props} ref={ref} type="checkbox" id={field.fieldId} aria-describedby={field.describedBy} aria-invalid={error ? true : ariaInvalid}
          className={`mt-[2px] accent-yellow cursor-pointer focus-visible:ring-2 focus-visible:ring-yellow disabled:cursor-not-allowed ${inputClassName}`} />
        {label && <label htmlFor={field.fieldId}>{label}</label>}
      </div>
      <FieldFeedback {...field} error={error} helperText={helperText} />
    </div>
  );
});
Checkbox.displayName = 'Checkbox';
