/** Small indicator shown while the assistant is replying. */
export function TypingIndicator()
{
  return (
    <div
      className="inline-flex items-center rounded-2xl rounded-bl-sm border border-border bg-dark-soft px-4 py-2 text-purple"
    >
      <span className="animate-pulse tracking-[0.25em]">
        ...
      </span>
    </div>
  );
}
