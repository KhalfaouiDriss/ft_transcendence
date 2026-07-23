import React from 'react';
import './BackgroundDecoration.css';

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
    <div className="background-decoration-container">
      <div className="background-glow glow-one" />
      <div className="background-glow glow-two" />

      {/* HORIZONTAL WORD TRAINS (LANDING PAGE) */}
      {showWordTrains && (
        <div className="word-trains-wrapper">
          {/* LINE 1 - FAST */}
          <div className="word-train-line line-fast">
            <div className="word-train-track track-left">
              {[...STREAM_LINE_1, ...STREAM_LINE_1, ...STREAM_LINE_1].map((word, idx) => (
                <span key={`a-${idx}`} className="word-pill pill-yellow">
                  {word}
                </span>
              ))}
            </div>
            <div className="word-train-track track-left" aria-hidden="true">
              {[...STREAM_LINE_1, ...STREAM_LINE_1, ...STREAM_LINE_1].map((word, idx) => (
                <span key={`b-${idx}`} className="word-pill pill-yellow">
                  {word}
                </span>
              ))}
            </div>
          </div>

          {/* LINE 2 - MEDIUM */}
          <div className="word-train-line line-medium">
            <div className="word-train-track track-right">
              {[...STREAM_LINE_2, ...STREAM_LINE_2, ...STREAM_LINE_2].map((word, idx) => (
                <span key={`a-${idx}`} className="word-pill pill-purple">
                  {word}
                </span>
              ))}
            </div>
            <div className="word-train-track track-right" aria-hidden="true">
              {[...STREAM_LINE_2, ...STREAM_LINE_2, ...STREAM_LINE_2].map((word, idx) => (
                <span key={`b-${idx}`} className="word-pill pill-purple">
                  {word}
                </span>
              ))}
            </div>
          </div>

          {/* LINE 3 - SLOWER */}
          <div className="word-train-line line-slow">
            <div className="word-train-track track-left">
              {[...STREAM_LINE_3, ...STREAM_LINE_3, ...STREAM_LINE_3].map((word, idx) => (
                <span key={`a-${idx}`} className="word-pill pill-white">
                  {word}
                </span>
              ))}
            </div>
            <div className="word-train-track track-left" aria-hidden="true">
              {[...STREAM_LINE_3, ...STREAM_LINE_3, ...STREAM_LINE_3].map((word, idx) => (
                <span key={`b-${idx}`} className="word-pill pill-white">
                  {word}
                </span>
              ))}
            </div>
          </div>

          {/* LINE 4 - SLOWEST */}
          <div className="word-train-line line-slower">
            <div className="word-train-track track-right">
              {[...STREAM_LINE_4, ...STREAM_LINE_4, ...STREAM_LINE_4].map((word, idx) => (
                <span key={`a-${idx}`} className="word-pill pill-gold">
                  {word}
                </span>
              ))}
            </div>
            <div className="word-train-track track-right" aria-hidden="true">
              {[...STREAM_LINE_4, ...STREAM_LINE_4, ...STREAM_LINE_4].map((word, idx) => (
                <span key={`b-${idx}`} className="word-pill pill-gold">
                  {word}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VERTICAL WORD TRAINS ON BOTH SIDES (HOME PAGE & LOBBY ROOMS) */}
      {showVerticalWordTrains && (
        <div
          className="vertical-word-trains-container"
          style={verticalOpacity !== undefined ? { opacity: verticalOpacity } : undefined}
        >
          {/* LEFT SIDE */}
          <div className="vertical-side side-left">
            <div className="vertical-column col-fast">
              <div className="vertical-track track-up">
                {[...STREAM_LINE_1, ...STREAM_LINE_1].map((word, idx) => (
                  <span key={`l1a-${idx}`} className="word-pill pill-yellow">
                    {word}
                  </span>
                ))}
              </div>
              <div className="vertical-track track-up" aria-hidden="true">
                {[...STREAM_LINE_1, ...STREAM_LINE_1].map((word, idx) => (
                  <span key={`l1b-${idx}`} className="word-pill pill-yellow">
                    {word}
                  </span>
                ))}
              </div>
            </div>

            <div className="vertical-column col-slow">
              <div className="vertical-track track-down">
                {[...STREAM_LINE_2, ...STREAM_LINE_2].map((word, idx) => (
                  <span key={`l2a-${idx}`} className="word-pill pill-purple">
                    {word}
                  </span>
                ))}
              </div>
              <div className="vertical-track track-down" aria-hidden="true">
                {[...STREAM_LINE_2, ...STREAM_LINE_2].map((word, idx) => (
                  <span key={`l2b-${idx}`} className="word-pill pill-purple">
                    {word}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT SIDE */}
          <div className="vertical-side side-right">
            <div className="vertical-column col-slow">
              <div className="vertical-track track-down">
                {[...STREAM_LINE_3, ...STREAM_LINE_3].map((word, idx) => (
                  <span key={`r1a-${idx}`} className="word-pill pill-white">
                    {word}
                  </span>
                ))}
              </div>
              <div className="vertical-track track-down" aria-hidden="true">
                {[...STREAM_LINE_3, ...STREAM_LINE_3].map((word, idx) => (
                  <span key={`r1b-${idx}`} className="word-pill pill-white">
                    {word}
                  </span>
                ))}
              </div>
            </div>

            <div className="vertical-column col-fast">
              <div className="vertical-track track-up">
                {[...STREAM_LINE_4, ...STREAM_LINE_4].map((word, idx) => (
                  <span key={`r2a-${idx}`} className="word-pill pill-gold">
                    {word}
                  </span>
                ))}
              </div>
              <div className="vertical-track track-up" aria-hidden="true">
                {[...STREAM_LINE_4, ...STREAM_LINE_4].map((word, idx) => (
                  <span key={`r2b-${idx}`} className="word-pill pill-gold">
                    {word}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
