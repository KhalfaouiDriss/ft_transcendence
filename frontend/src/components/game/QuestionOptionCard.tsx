import React from 'react';
import { Player, QuestionOption } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import './QuestionOptionCard.css';

interface QuestionOptionCardProps {
  option: QuestionOption;
  index: number;
  isSelected: boolean;
  isRevealed: boolean;
  isCorrect?: boolean;
  voters?: Player[];
  onSelect: (optionId: string) => void;
  disabled?: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const QuestionOptionCard: React.FC<QuestionOptionCardProps> = ({
  option,
  index,
  isSelected,
  isRevealed,
  isCorrect,
  voters = [],
  onSelect,
  disabled = false,
}) => {
  let stateClass = '';
  if (isRevealed) {
    if (isCorrect) stateClass = 'correct';
    else if (isSelected && !isCorrect) stateClass = 'incorrect';
  } else if (isSelected) {
    stateClass = 'selected';
  }

  return (
    <button
      className={`question-option-card ${stateClass}`}
      onClick={() => !disabled && !isRevealed && onSelect(option.id)}
      disabled={disabled || isRevealed}
    >
      <div className="option-letter-badge">{OPTION_LETTERS[index] || index + 1}</div>

      <div className="option-content">
        <span className="option-text">{option.text}</span>

        {/* REVEAL PHASE: SHOW VOTER AVATARS & REVEAL ICON */}
        {isRevealed && (
          <div className="option-voters">
            {voters.map((p) => (
              <Avatar
                key={p.id}
                src={p.avatarUrl}
                name={p.nickname}
                size="sm"
                className="voter-avatar"
              />
            ))}

            {isCorrect && <span className="reveal-badge correct-badge">✓ Correct</span>}
            {isSelected && !isCorrect && <span className="reveal-badge wrong-badge">✕ Incorrect</span>}
          </div>
        )}
      </div>
    </button>
  );
};
