import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

interface ChatInputProps {
  isLoading: boolean;
  onSend: (message: string) => void | Promise<void>;
  shouldFocus?: boolean;
}

/** Message field and send button for the chat panel. */
export function ChatInput({ isLoading, onSend, shouldFocus = false }: ChatInputProps) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const canSend = text.trim().length > 0 && !isLoading;

  useEffect(() => {
    if (shouldFocus) inputRef.current?.focus();
  }, [shouldFocus]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message || isLoading) return;

    void onSend(message);
    setText('');
  }

  return (
    <form className="flex items-center gap-2 border-t border-border bg-dark-card p-3" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="chatbot-message-input">
        Your message
      </label>
      <input
        ref={inputRef}
        id="chatbot-message-input"
        className="min-w-0 flex-1 rounded-xl border border-border bg-dark-soft px-4 py-3 text-sm text-text outline-none placeholder:text-muted focus:border-purple disabled:opacity-60"
        type="text"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        placeholder={isLoading ? 'Please wait for the reply…' : 'Type your message…'}
        maxLength={500}
        disabled={isLoading}
        autoComplete="off"
      />
      <button
        className="rounded-xl bg-yellow px-4 py-3 text-sm font-semibold text-dark transition-colors hover:bg-yellow-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple disabled:cursor-not-allowed disabled:opacity-50"
        type="submit"
        disabled={!canSend}
        aria-label="Send message"
      >
        Send
      </button>
    </form>
  );
}
