import { useState } from 'react';
import { ChatWindow } from './components/ChatWindow';
import chat from '@/assets/chat.svg';
import close from '@/assets/x.svg';
import { useLocation } from 'react-router-dom';

/** Floating chat launcher that keeps the chat panel mounted between opens. */
export function ChatbotWidget()
{
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const isGame = location.pathname.startsWith('/game');

  function toggleChat()
  {
    setIsOpen((open) => !open);
  }

  return (
    <>
      {!isGame &&
        <>
          <ChatWindow isOpen={isOpen} onClose={() => setIsOpen(false)} />
            <button
              className="fixed bottom-6 right-6 z-[101] flex h-14 w-14 items-center justify-center rounded-full bg-yellow text-dark shadow-lg transition-transform hover:scale-105 hover:bg-yellow-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-4"
              type="button"
              onClick={toggleChat}
              aria-label={isOpen ? 'Close chatbot' : 'Open chatbot'}
              aria-expanded={isOpen}
              aria-controls="chatbot-panel"
            >
              {isOpen ? (
                <img src={close} alt="" className='h-6 w-6' />
              ) : (
                <img src={chat} alt="" className='h-6 w-6' />
              )}
            </button>
        </>
      }
    </>
  );
}
