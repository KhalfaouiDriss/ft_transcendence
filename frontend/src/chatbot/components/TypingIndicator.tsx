/** Small accessible indicator shown while the assistant is replying. */
export function TypingIndicator()
{
  return (
    <div
      className="inline-flex items-center rounded-2xl rounded-bl-sm border border-border bg-dark-soft px-4 py-2 text-purple"
      role="status"
      aria-label="Assistant is typing"
    >
      <span className="sr-only">Assistant is typing</span>
      <span aria-hidden="true" className="animate-pulse tracking-[0.25em]">
        ...
      </span>
    </div>
  );
}

/**
 * export function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="Assistant is typing"
      className="rounded-2xl bg-dark-soft px-4 py-2 text-purple"
    >
      <span className="animate-pulse">...</span>
    </div>
  );
}
 */