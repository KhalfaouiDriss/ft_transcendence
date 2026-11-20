import React from 'react';
import { Card } from '@/components/ui/Card';
import { Player, QuestionOption } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';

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
  const optionLetter = OPTION_LETTERS[index] || String(index + 1);

  // Determine dynamic classes based on state
  let cardBgClass = 'bg-white/5 border-border';
  let badgeBgClass = 'bg-white/10 text-muted';
  let cardShadowClass = '';
  let cardHoverClass = 'hover:bg-white/10 hover:border-yellow/40 hover:-translate-y-[3px]';

  if (isRevealed) {
    if (isCorrect) {
      cardBgClass = 'bg-[#22c55e]/15 border-green shadow-[0_0_25px_rgba(34,197,94,0.25)]';
      badgeBgClass = 'bg-green text-[#111]';
    } else if (isSelected && !isCorrect) {
      cardBgClass = 'bg-red-600 border-red shadow-[0_0_25px_rgba(239,68,68,0.25)]';
      badgeBgClass = 'bg-danger-hover text-white';
    }
    // Remove hover effects when revealed/disabled
    cardHoverClass = '';
  } else if (isSelected) {
    cardBgClass = 'bg-yellow/12 border-yellow shadow-[0_0_25px_rgba(250,204,21,0.2)]';
    badgeBgClass = 'bg-yellow text-[#111]';
  }

  // If globally disabled (but not revealed/selected), kill hover
  if (disabled) {
    cardHoverClass = '';
  }

  const ariaLabel = `Option ${optionLetter}: ${option.text}${
    isSelected ? ', selected' : ''
  }${
    isRevealed
      ? isCorrect
        ? ', correct answer'
        : isSelected
        ? ', incorrect answer'
        : ''
      : ''
  }`;

  return (
    <Card as="button" type="button" variant="plain" hoverable={false}
      aria-pressed={isSelected}
      aria-label={ariaLabel}
      aria-keyshortcuts={`${optionLetter} ${index + 1}`}
      className={`w-full p-[18px_22px] rounded-[16px] backdrop-blur-[14px] text-white flex items-center gap-[16px] text-left transition-all relative cursor-pointer focus-visible:ring-offset-[#0e0e11] ${cardBgClass} ${cardHoverClass} ${cardShadowClass} ${
        disabled || isRevealed ? 'cursor-default' : ''
      }`}
      onClick={() => !disabled && !isRevealed && onSelect(option.id)}
      disabled={disabled || isRevealed}
    >
      <div
        className={`w-[38px] h-[38px] rounded-[11px] font-[900] text-[1.1rem] flex items-center justify-center shrink-0 ${badgeBgClass}`}
        aria-hidden="true"
      >
        {optionLetter}
      </div>

      <div className="flex-1 flex flex-col gap-[8px]">
        {isSelected && !isRevealed && <span aria-hidden="true" className="text-yellow text-[0.75rem] font-bold">Selected</span>}
        <div className="flex items-center justify-between gap-[12px]">
          <span className="text-[1.05rem] font-[600] leading-[1.4]">{option.text}</span>
          {!isRevealed && !disabled && (
            <kbd
              className="text-[0.72rem] font-bold px-[7px] py-[2px] rounded-[6px] bg-white/5 border border-white/10 text-muted shrink-0 hidden sm:inline-block"
              title={`Press ${optionLetter} or ${index + 1} while an answer option has keyboard focus`}
            >
              Key [{optionLetter}]
            </kbd>
          )}
        </div>

        {/* REVEAL PHASE: SHOW VOTER AVATARS & REVEAL ICON */}
        {isRevealed && (
          <div className="flex items-center gap-[8px] flex-wrap mt-[4px]">
            {voters.map((p, vIdx) => (
              <div key={p.id || `voter-${p.nickname}-${vIdx}`} className="shadow-[0_0_10px_rgba(0,0,0,0.5)] rounded-full">
                <Avatar src={p.avatarUrl} name={p.nickname} size="sm" />
              </div>
            ))}

            {isCorrect && (
              <Badge variant="green" appearance="status" bordered={false} size="custom" uppercase={false} className="text-[0.75rem] p-[3px_8px] !rounded-[6px] ml-auto">
                ✓ Correct
              </Badge>
            )}
            {isSelected && !isCorrect && (
              <Badge variant="red" appearance="status" bordered={false} size="custom" uppercase={false} className="text-[0.75rem] p-[3px_8px] !rounded-[6px] ml-auto">
                ✕ Incorrect
              </Badge>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};
