/** A message displayed in the chat transcript. */
export interface ChatMessage
{
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
  sources?: Source[];
}

/** A source used to ground an assistant answer. */
export interface Source
{
  type: 'docs' | 'wikipedia';
  title: string;
  file?: string | null;
  section?: string | null;
  url?: string | null;
}

/** Payload accepted by POST /api/chat. */
export interface ChatRequest
{
  message: string;
}

/** Payload returned by POST /api/chat. */
export interface ChatResponse
{
  answer: string;
  sources: Source[];
  tools: string[];
}

