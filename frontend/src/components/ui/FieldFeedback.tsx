import type { ReactNode } from 'react';

export interface FieldFeedbackProps {
  error?: string;
  helperText?: ReactNode;
}

export function FieldFeedback({ error, helperText }: FieldFeedbackProps) {
  if (error) {
    return <span className="block mt-[6px] text-[0.78rem] text-red font-medium">{error}</span>;
  }
  return helperText
    ? <span className="block mt-[6px] text-[0.78rem] text-muted">{helperText}</span>
    : null;
}
