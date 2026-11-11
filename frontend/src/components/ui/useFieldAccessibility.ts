import { useId } from 'react';
import type { ReactNode } from 'react';

export interface FieldFeedbackProps {
  error?: string;
  helperText?: ReactNode;
}

export function useFieldAccessibility({ id, error, helperText, describedBy }: FieldFeedbackProps & {
  id?: string;
  describedBy?: string;
}) {
  const generatedId = useId();
  const fieldId = id ?? `field-${generatedId}`;
  const errorId = `${fieldId}-error`;
  const helperId = `${fieldId}-helper`;
  const descriptionIds = [describedBy, error ? errorId : helperText ? helperId : undefined]
    .filter(Boolean).join(' ').split(/\s+/).filter(Boolean);

  return {
    fieldId, errorId, helperId,
    describedBy: [...new Set(descriptionIds)].join(' ') || undefined,
  };
}
