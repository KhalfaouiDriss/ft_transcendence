import { useChat } from '../useChat';
import { ChatInput } from './ChatInput';
import { MessageList } from './MessageList';
import close from '@/assets/x.svg';

interface ChatWindowProps {
  isOpen: boolean;
  onClose: () => void;
}

const suggestions = [
  'How do I play?',
  'How do rooms work?',
  'What data do you store about me?',
];

/** Chat panel containing the conversation, status, and message input. */
export function ChatWindow({ isOpen, onClose }: ChatWindowProps) {
  const { messages, isLoading, error, sendMessage, clearError } = useChat();

  return (
    <section
      id="chatbot-panel"
      className={`${isOpen ? 'flex' : 'hidden'} fixed bottom-24 right-4 z-[100] h-[min(70vh,560px)] w-[calc(100vw-2rem)] max-w-[390px] flex-col overflow-hidden rounded-2xl bg-dark shadow-2xl sm:right-6`}
      aria-labelledby="chatbot-title"
      aria-hidden={!isOpen}
    >
      <header className="flex items-center justify-between border-b border-border bg-dark-card px-4 py-3">
        <div>
          <h2 id="chatbot-title" className="text-base font-semibold text-text">
            Aitquiz assistant
          </h2>
          <p className="mt-0.5 text-xs text-muted">Ask a question about Aitquiz or general knowledge</p>
        </div>
        <button
          className="rounded-lg p-2 text-muted transition-colors hover:bg-white/5 hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple"
          type="button"
          onClick={onClose}
          aria-label="Close chat"
        >
          <img src={close} alt="" className='h-4 w-4 invert'/>
        </button>
      </header>

      {messages.length === 0 && (
        <div className="border-b border-border px-4 py-4">
          <p className="text-sm font-medium text-text">Hi! What would you like to know?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                className="rounded-full border border-border px-3 py-1.5 text-left text-xs text-purple transition-colors hover:border-purple hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple disabled:opacity-50"
                type="button"
                onClick={() => void sendMessage(suggestion)}
                disabled={isLoading}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      <MessageList messages={messages} isLoading={isLoading} />

      {error && (
        <div className="flex items-start justify-between gap-3 border-t border-danger/30 bg-dark-soft px-4 py-2 text-sm text-danger" role="alert">
          <p>{error}</p>
          <button
            className="shrink-0 font-semibold hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple"
            type="button"
            onClick={clearError}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      <ChatInput isLoading={isLoading} onSend={sendMessage} shouldFocus={isOpen} />
    </section>
  );
}
