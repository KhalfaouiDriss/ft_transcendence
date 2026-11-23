import type { ChatMessage } from '../types';

interface MessageBubbleProps
{
  message: ChatMessage;
}

function renderAssistantText(text: string)
{
  return text.split(/(\*\*[\s\S]+?\*\*)/g).map((part, index) => {
    const isBold = part.startsWith('**') && part.endsWith('**') && part.length > 4;
    return isBold
      ? <strong className="font-semibold" key={index}>{part.slice(2, -2)}</strong>
      : part;
  });
}

/** Displays one chat message and any sources attached to an assistant reply. */
export function MessageBubble({ message }: MessageBubbleProps)
{
  const isUser = message.role === 'user';

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className="max-w-[85%] sm:max-w-[75%]">
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'rounded-br-sm bg-yellow text-dark'
              : message.isError
                ? 'rounded-bl-sm border border-danger/40 bg-dark-soft text-danger'
                : 'rounded-bl-sm border border-border bg-dark-soft text-text'
          }`}
        >
          <p className="whitespace-pre-wrap">
            {isUser ? message.content : renderAssistantText(message.content)}
          </p>
        </div>

        {!isUser && message.sources && message.sources.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Answer sources">
            {message.sources.map((source, index) => (
              <li key={`${source.type}-${source.title}-${index}`}>
                {source.type === 'wikipedia' && source.url ? (
                  <a
                    className="inline-block rounded-full border border-border px-2.5 py-1 text-xs text-purple transition-colors hover:border-purple hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple"
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {source.title}
                  </a>
                ) : (
                  <span className="inline-block rounded-full border border-border px-2.5 py-1 text-xs text-muted">
                    {source.title}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
