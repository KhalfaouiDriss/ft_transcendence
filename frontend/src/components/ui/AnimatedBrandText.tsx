import React from 'react';
import './AnimatedBrandText.css';

export const AnimatedBrandText: React.FC<{ className?: string }> = ({ className = '' }) => {
  const letters = 'AitQUIZ'.split('');
  return (
    <span className={`animated-brand-text ${className}`}>
      {letters.map((letter, index) => (
        <span key={index} style={{ animationDelay: `${index * 0.1}s` }}>
          {letter}
        </span>
      ))}
    </span>
  );
};
