import React from 'react';
import { useFieldAccessibility, type FieldFeedbackProps } from './useFieldAccessibility';
import { FieldFeedback } from './FieldFeedback';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement>, FieldFeedbackProps {
  label?: string;
  selectClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({
  id, label, error, helperText, children, className = '', selectClassName = '',
  'aria-describedby': describedBy, 'aria-invalid': ariaInvalid, ...props
}, ref) => {
  const field = useFieldAccessibility({ id, error, helperText, describedBy });
  return (
    <div className={className}>
      {label && <label htmlFor={field.fieldId} className="block text-[0.82rem] text-[#d4d4d8] mb-[8px]">{label}</label>}
      <select {...props} ref={ref} id={field.fieldId} aria-describedby={field.describedBy} aria-invalid={error ? true : ariaInvalid}
        className={`w-full p-[13px] outline-none rounded-[10px] border border-zinc-500 bg-[#1a1a1f] text-text text-[0.78rem] focus:border-yellow focus-visible:ring-2 focus-visible:ring-yellow disabled:cursor-not-allowed disabled:opacity-60 ${error ? '!border-red' : ''} ${selectClassName}`}>
        {children}
      </select>
      <FieldFeedback {...field} error={error} helperText={helperText} />
    </div>
  );
});
Select.displayName = 'Select';
