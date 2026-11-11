import type { FieldFeedbackProps } from './useFieldAccessibility';

export function FieldFeedback({ error, helperText, errorId, helperId }: FieldFeedbackProps & {
  errorId: string;
  helperId: string;
}) {
  if (error) {
    return <span id={errorId} role="alert" className="block mt-[6px] text-[0.78rem] text-red font-medium">{error}</span>;
  }
  return helperText
    ? <span id={helperId} className="block mt-[6px] text-[0.78rem] text-muted">{helperText}</span>
    : null;
}
