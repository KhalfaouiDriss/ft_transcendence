import React from 'react';
import bgImage from '../../assets/background.png';

interface BackgroundDecorationProps {
  showWordTrains?: boolean;
}

const STREAM_LINE_1 = [
  '⚡ TECHNOLOGY', '🤖 AI & ML', '🧠 SCIENCE', '⚛️ QUANTUM PHYSICS',
  '💻 PROGRAMMING', '🐍 PYTHON', '🔒 CYBERSECURITY', '🤖 NEURAL NETWORKS',
  '🚀 ALGORITHMS', '⚡ WEB DEV', '💾 DATABASES', '⚙️ SOFTWARE ENGINE'
];

const STREAM_LINE_2 = [
  '🏛️ HISTORY', '📜 ANCIENT REVOLUTIONS', '🌍 GEOGRAPHY', '🗺️ CAPITALS & MAPS',
  '🎨 ART & CULTURE', '🏛️ MONARCHIES', '🌐 WORLD WARS', '🗽 LANDMARKS',
  '📜 MYTHOLOGY', '🏰 MIDDLE AGES'
];

const STREAM_LINE_3 = [
  '🎮 GAMING', '🎬 CINEMA & MOVIES', '🪐 ASTRONOMY', '🔭 BLACK HOLES',
  '⚽ SPORTS', '📐 MATHEMATICS', '📊 DATA SCIENCE', '🧪 CHEMISTRY',
  '🎵 MUSIC & POP CULTURE', '🕹️ RETRO GAMES'
];

const STREAM_LINE_4 = [
  '💡 TRIVIA ARENA', '🏆 GLOBAL LEADERBOARD', '🧠 THINK PLAY MASTER',
  '🔥 STREAK MULTIPLIER', '🎯 ACCURACY', '⚡ REALTIME MULTIPLAYER',
  '🤖 AI QUIZ GENERATOR', '👑 CHAMPIONSHIPS'
];

interface WordTrainRowConfig {
  id: string;
  words: readonly string[];
  direction: 'left' | 'right';
  durationSeconds: number;
  chipClassName: string;
}

const WORD_TRAIN_ROWS: readonly WordTrainRowConfig[] = [
  {
    id: 'technology',
    words: STREAM_LINE_1,
    direction: 'left',
    durationSeconds: 30,
    chipClassName: 'bg-yellow/10 text-yellow !border-yellow/25 shadow-[0_0_20px_rgba(250,204,21,0.1)]',
  },
  {
    id: 'world',
    words: STREAM_LINE_2,
    direction: 'right',
    durationSeconds: 50,
    chipClassName: 'bg-purple/10 text-purple !border-purple/25 shadow-[0_0_20px_rgba(139,92,246,0.1)]',
  },
  {
    id: 'entertainment',
    words: STREAM_LINE_3,
    direction: 'left',
    durationSeconds: 75,
    chipClassName: 'bg-white/5 text-white/85 !border-white/10',
  },
  {
    id: 'arena',
    words: STREAM_LINE_4,
    direction: 'right',
    durationSeconds: 105,
    chipClassName: 'bg-[#eab308]/15 text-yellow-light !border-yellow/35 shadow-[0_0_25px_rgba(250,204,21,0.15)]',
  },
];

const CHIP_BASE_CLASSES = [
  'px-[20px] py-[9px] rounded-[14px] text-[0.85rem] font-extrabold tracking-[0.04em] font-sans',
  'border border-border backdrop-blur-[10px] inline-flex items-center gap-[8px] shrink-0',
  'max-[768px]:px-[14px] max-[768px]:py-[6px] max-[768px]:text-[0.75rem]',
].join(' ');

const WordTrainRow: React.FC<WordTrainRowConfig> = ({ words, direction, durationSeconds, chipClassName }) => {
  // Fill each track, then render two identical tracks for a seamless loop.
  const trackWords = [...words, ...words, ...words];
  const animationClass = direction === 'left' ? 'animate-marquee-left' : 'animate-marquee-right';

  return (
    <div className="w-full overflow-hidden flex whitespace-nowrap select-none">
      {[0, 1].map((copy) => (
        <div
          key={copy}
          className={`flex items-center gap-[14px] shrink-0 pr-[14px] will-change-transform ${animationClass}`}
          style={{ animationDuration: `${durationSeconds}s` }}
        >
          {trackWords.map((word, index) => (
            <span key={`${word}-${index}`} className={`${CHIP_BASE_CLASSES} ${chipClassName}`}>
              {word}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
};

export const BackgroundDecoration: React.FC<BackgroundDecorationProps> = ({ showWordTrains = false }) => (
  <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
    {showWordTrains && (
      <div className="absolute top-1/2 left-[-50vw] w-[200vw] -translate-y-1/2 flex flex-col gap-[14px] opacity-25 max-[768px]:opacity-20 max-[768px]:gap-[10px]">
        {WORD_TRAIN_ROWS.map((row) => <WordTrainRow key={row.id} {...row} />)}
      </div>
    )}

    {/* Shared background image, with optional word trains layered above it. */}
    <div
      className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${bgImage})`, opacity: 0.3 }}
    />
  </div>
);
