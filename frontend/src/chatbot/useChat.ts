import { useState } from 'react';
import { sendChatMessage } from './chatApi';
import type { ChatMessage } from './types';

export function useChat()
{
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendMessage(text: string)
  {
    const message = text.trim();

    if (!message || isLoading) return;

    if (message.length > 500) {
      setError('Messages must be 500 characters or fewer.');
      return;
    }

    setError(null);

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: message,
    };

    setMessages((current) => [...current, userMessage]);
    setIsLoading(true);

    try {
      const response = await sendChatMessage(message);

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response.answer,
        sources: response.sources,
      };

      setMessages((current) => [...current, assistantMessage]);
    } catch (caughtError) {
      const errorMessage = caughtError instanceof Error
        ? caughtError.message
        : 'Failed to send message. Please try again.';

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }

  function clearError()
  {
    setError(null);
  }

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearError,
  };
}
