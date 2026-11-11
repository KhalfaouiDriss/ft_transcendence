import React from 'react';
import { useFieldAccessibility, type FieldFeedbackProps } from './useFieldAccessibility';
import { FieldFeedback } from './FieldFeedback';

export interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>, FieldFeedbackProps {
  label?: React.ReactNode;
  inputClassName?: string;
}

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(({
  id, label, error, helperText, className = '', inputClassName = '',
  'aria-describedby': describedBy, 'aria-invalid': ariaInvalid, ...props
}, ref) => {
  const field = useFieldAccessibility({ id, error, helperText, describedBy });
  return (
    <div className={className}>
      {label && <label htmlFor={field.fieldId} className="block text-[0.82rem] text-[#d4d4d8] mb-[8px]">{label}</label>}
      <input {...props} ref={ref} type="range" id={field.fieldId} aria-describedby={field.describedBy} aria-invalid={error ? true : ariaInvalid}
        className={`w-full accent-yellow cursor-pointer focus-visible:ring-2 focus-visible:ring-yellow disabled:cursor-not-allowed ${inputClassName}`} />
      <FieldFeedback {...field} error={error} helperText={helperText} />
    </div>
  );
});
Slider.displayName = 'Slider';
