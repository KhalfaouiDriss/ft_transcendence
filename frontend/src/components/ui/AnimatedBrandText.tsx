import React from 'react';

export const AnimatedBrandText: React.FC<{ className?: string }> = ({ className = '' }) => {
  const letters = 'AitQUIZ'.split('');
  return (
    <span className={`inline-flex font-normal tracking-wide [font-family:'Fredoka_One',cursive,sans-serif] [text-shadow:0_0_8px_rgba(250,204,21,0.5),0_0_16px_rgba(250,204,21,0.3)] ${className}`}>
      {letters.map((letter, index) => (
        <span key={`${letter}-${index}`} className="inline-block animate-jump-letter" style={{ animationDelay: `${index * 0.1}s` }}>
          {letter}
        </span>
      ))}
    </span>
  );
};
