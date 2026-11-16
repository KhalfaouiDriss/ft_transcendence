import type { ChatRequest, ChatResponse } from './types';

const CHAT_ENDPOINT = '/api/chat';

/** Sends one message to the chatbot API and returns its response. */
export async function sendChatMessage(message: string): Promise<ChatResponse>
{
  const request: ChatRequest = { message };

  const response = await fetch(CHAT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error('Failed to send message. Please try again.');
  }

  return (await response.json()) as ChatResponse;
}
