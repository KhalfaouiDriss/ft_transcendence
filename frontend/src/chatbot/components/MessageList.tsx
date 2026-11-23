import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../types';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';

interface MessageListProps
{
  messages: ChatMessage[];
  isLoading: boolean;
}

/** Scrollable conversation transcript that follows the newest message. */
export function MessageList({ messages, isLoading }: MessageListProps)
{
  const latestMessageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    latestMessageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading]);

  return (
    <div
      className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4"
      role="log"
      aria-label="Chat messages"
      aria-live="polite"
      aria-relevant="additions text"
    >
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}

      {isLoading && <TypingIndicator />}

      <div ref={latestMessageRef} aria-hidden="true" />
    </div>
  );
}
