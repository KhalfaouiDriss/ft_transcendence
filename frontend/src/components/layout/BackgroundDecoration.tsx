import React from 'react';
import bgImage from '../../assets/background.png';

interface BackgroundDecorationProps {
  showWordTrains?: boolean;
  showVerticalWordTrains?: boolean;
  verticalOpacity?: number;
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

export const BackgroundDecoration: React.FC<BackgroundDecorationProps> = ({
  showWordTrains = false,
  showVerticalWordTrains = false,
  verticalOpacity = 0.28,
}) => {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* GLOWS DELETED FROM HERE AS THEY WERE LIKELY CUSTOM BLOBS WE CAN ADD BACK LATER IF NEEDED. FOR NOW KEEPING SIMPLE */}

      {/* HORIZONTAL WORD TRAINS (LANDING PAGE) */}
      {showWordTrains && (
        <div className="absolute top-1/2 left-[-50vw] w-[200vw] -translate-y-1/2 flex flex-col gap-[14px] opacity-25 max-[768px]:opacity-20 max-[768px]:gap-[10px]">
          {/* LINE 1 - FAST */}
          <div className="w-full overflow-hidden flex whitespace-nowrap select-none">
            <div className="flex items-center gap-[14px] shrink-0 pr-[14px] will-change-transform animate-marquee-left [animation-duration:30s]">
              {[...STREAM_LINE_1, ...STREAM_LINE_1, ...STREAM_LINE_1].map((word, idx) => (
                <span key={`a-${idx}`} className="px-[20px] py-[9px] rounded-[14px] text-[0.85rem] font-extrabold tracking-[0.04em] font-sans border border-border backdrop-blur-[10px] inline-flex items-center gap-[8px] shrink-0 bg-yellow/10 text-yellow !border-yellow/25 shadow-[0_0_20px_rgba(250,204,21,0.1)] max-[768px]:px-[14px] max-[768px]:py-[6px] max-[768px]:text-[0.75rem]">
                  {word}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-[14px] shrink-0 pr-[14px] will-change-transform animate-marquee-left [animation-duration:30s]" aria-hidden="true">
              {[...STREAM_LINE_1, ...STREAM_LINE_1, ...STREAM_LINE_1].map((word, idx) => (
                <span key={`b-${idx}`} className="px-[20px] py-[9px] rounded-[14px] text-[0.85rem] font-extrabold tracking-[0.04em] font-sans border border-border backdrop-blur-[10px] inline-flex items-center gap-[8px] shrink-0 bg-yellow/10 text-yellow !border-yellow/25 shadow-[0_0_20px_rgba(250,204,21,0.1)] max-[768px]:px-[14px] max-[768px]:py-[6px] max-[768px]:text-[0.75rem]">
                  {word}
                </span>
              ))}
            </div>
          </div>

          {/* LINE 2 - MEDIUM */}
          <div className="w-full overflow-hidden flex whitespace-nowrap select-none">
            <div className="flex items-center gap-[14px] shrink-0 pr-[14px] will-change-transform animate-marquee-right [animation-duration:50s]">
              {[...STREAM_LINE_2, ...STREAM_LINE_2, ...STREAM_LINE_2].map((word, idx) => (
                <span key={`a-${idx}`} className="px-[20px] py-[9px] rounded-[14px] text-[0.85rem] font-extrabold tracking-[0.04em] font-sans border border-border backdrop-blur-[10px] inline-flex items-center gap-[8px] shrink-0 bg-purple/10 text-purple !border-purple/25 shadow-[0_0_20px_rgba(139,92,246,0.1)] max-[768px]:px-[14px] max-[768px]:py-[6px] max-[768px]:text-[0.75rem]">
                  {word}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-[14px] shrink-0 pr-[14px] will-change-transform animate-marquee-right [animation-duration:50s]" aria-hidden="true">
              {[...STREAM_LINE_2, ...STREAM_LINE_2, ...STREAM_LINE_2].map((word, idx) => (
                <span key={`b-${idx}`} className="px-[20px] py-[9px] rounded-[14px] text-[0.85rem] font-extrabold tracking-[0.04em] font-sans border border-border backdrop-blur-[10px] inline-flex items-center gap-[8px] shrink-0 bg-purple/10 text-purple !border-purple/25 shadow-[0_0_20px_rgba(139,92,246,0.1)] max-[768px]:px-[14px] max-[768px]:py-[6px] max-[768px]:text-[0.75rem]">
                  {word}
                </span>
              ))}
            </div>
          </div>

          {/* LINE 3 - SLOWER */}
          <div className="w-full overflow-hidden flex whitespace-nowrap select-none">
            <div className="flex items-center gap-[14px] shrink-0 pr-[14px] will-change-transform animate-marquee-left [animation-duration:75s]">
              {[...STREAM_LINE_3, ...STREAM_LINE_3, ...STREAM_LINE_3].map((word, idx) => (
                <span key={`a-${idx}`} className="px-[20px] py-[9px] rounded-[14px] text-[0.85rem] font-extrabold tracking-[0.04em] font-sans border border-border backdrop-blur-[10px] inline-flex items-center gap-[8px] shrink-0 bg-white/5 text-white/85 !border-white/10 max-[768px]:px-[14px] max-[768px]:py-[6px] max-[768px]:text-[0.75rem]">
                  {word}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-[14px] shrink-0 pr-[14px] will-change-transform animate-marquee-left [animation-duration:75s]" aria-hidden="true">
              {[...STREAM_LINE_3, ...STREAM_LINE_3, ...STREAM_LINE_3].map((word, idx) => (
                <span key={`b-${idx}`} className="px-[20px] py-[9px] rounded-[14px] text-[0.85rem] font-extrabold tracking-[0.04em] font-sans border border-border backdrop-blur-[10px] inline-flex items-center gap-[8px] shrink-0 bg-white/5 text-white/85 !border-white/10 max-[768px]:px-[14px] max-[768px]:py-[6px] max-[768px]:text-[0.75rem]">
                  {word}
                </span>
              ))}
            </div>
          </div>

          {/* LINE 4 - SLOWEST */}
          <div className="w-full overflow-hidden flex whitespace-nowrap select-none">
            <div className="flex items-center gap-[14px] shrink-0 pr-[14px] will-change-transform animate-marquee-right [animation-duration:105s]">
              {[...STREAM_LINE_4, ...STREAM_LINE_4, ...STREAM_LINE_4].map((word, idx) => (
                <span key={`a-${idx}`} className="px-[20px] py-[9px] rounded-[14px] text-[0.85rem] font-extrabold tracking-[0.04em] font-sans border border-border backdrop-blur-[10px] inline-flex items-center gap-[8px] shrink-0 bg-[#eab308]/15 text-yellow-light !border-yellow/35 shadow-[0_0_25px_rgba(250,204,21,0.15)] max-[768px]:px-[14px] max-[768px]:py-[6px] max-[768px]:text-[0.75rem]">
                  {word}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-[14px] shrink-0 pr-[14px] will-change-transform animate-marquee-right [animation-duration:105s]" aria-hidden="true">
              {[...STREAM_LINE_4, ...STREAM_LINE_4, ...STREAM_LINE_4].map((word, idx) => (
                <span key={`b-${idx}`} className="px-[20px] py-[9px] rounded-[14px] text-[0.85rem] font-extrabold tracking-[0.04em] font-sans border border-border backdrop-blur-[10px] inline-flex items-center gap-[8px] shrink-0 bg-[#eab308]/15 text-yellow-light !border-yellow/35 shadow-[0_0_25px_rgba(250,204,21,0.15)] max-[768px]:px-[14px] max-[768px]:py-[6px] max-[768px]:text-[0.75rem]">
                  {word}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BACKGROUND IMAGE FOR HOME, LEADERBOARD, PROFILE */}
      {showVerticalWordTrains && (
        <div
          className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url(${bgImage})`,
            opacity: verticalOpacity !== undefined ? verticalOpacity : 1,
          }}
        />
      )}
    </div>
  );
};
