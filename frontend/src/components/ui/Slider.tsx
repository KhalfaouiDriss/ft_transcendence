import React from 'react';
import { FieldFeedback, type FieldFeedbackProps } from './FieldFeedback';

export interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>, FieldFeedbackProps {
  label?: React.ReactNode;
  inputClassName?: string;
}

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(({
  id, label, error, helperText, className = '', inputClassName = '',
  ...props
}, ref) => {
  const generatedId = React.useId();
  const fieldId = id ?? `field-${generatedId}`;
  return (
    <div className={className}>
      {label && <label htmlFor={fieldId} className="block text-[0.82rem] text-[#d4d4d8] mb-[8px]">{label}</label>}
      <input {...props} ref={ref} type="range" id={fieldId}
        className={`w-full accent-yellow cursor-pointer focus-visible:ring-2 focus-visible:ring-yellow disabled:cursor-not-allowed ${inputClassName}`} />
      <FieldFeedback error={error} helperText={helperText} />
    </div>
  );
});
Slider.displayName = 'Slider';
