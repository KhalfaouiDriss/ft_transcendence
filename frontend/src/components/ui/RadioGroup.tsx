import { useId } from 'react';

interface RadioGroupProps {
  label: string;
  value: string | null;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  tone?: 'yellow' | 'purple';
  busy?: boolean;
  error?: string;
}

export function RadioGroup({ label, value, options, onChange, tone = 'yellow', busy = false, error }: RadioGroupProps) {
  const id = useId();
  return (
    <fieldset disabled={busy} aria-busy={busy} aria-describedby={error ? `${id}-error` : undefined} className="min-w-0">
      <legend className="text-[0.82rem] font-semibold text-zinc-300 mb-[10px]">{label}</legend>
      {busy && <p role="status" className="text-muted text-[0.8rem] mb-[8px]">Loading choices…</p>}
      <div className="flex flex-wrap gap-[8px]">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input className="sr-only peer" type="radio" name={id} value={option.value}
              aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
              checked={value === option.value} onChange={() => onChange(option.value)} />
            <span className={`block p-[8px_14px] rounded-[10px] border text-[0.82rem] font-bold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-yellow ${value === option.value
              ? tone === 'purple' ? 'bg-purple/15 text-purple border-purple' : 'bg-yellow/15 text-yellow border-yellow'
              : 'bg-white/5 border-zinc-500 text-muted hover:bg-white/10 hover:text-white'}`}>
              {value === option.value && <span aria-hidden="true">✓ </span>}
              {option.label}
            </span>
          </label>
        ))}
      </div>
      {!busy && !options.length && <p className="text-muted text-[0.82rem]">No choices available.</p>}
      {error && <p id={`${id}-error`} role="alert" className="text-red text-[0.82rem] mt-[8px]">{error}</p>}
    </fieldset>
  );
}
