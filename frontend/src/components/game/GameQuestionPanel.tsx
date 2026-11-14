import React from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { QuestionOptionCard } from './QuestionOptionCard';
import type { Question } from '@/types';

interface GameQuestionPanelProps {
  question: Question;
  timerSeconds: number;
  timeLimitSeconds: number;
  selectedOptionId: string | null;
  isRevealed: boolean;
  disabled: boolean;
  onSelect: (id: string) => void;
}

export const GameQuestionPanel: React.FC<GameQuestionPanelProps> = ({
  question, timerSeconds, timeLimitSeconds, selectedOptionId, isRevealed, disabled, onSelect,
}) => (
  <Card variant="default" hoverable={false} className="flex-1 min-w-0 p-[45px_50px] rounded-[28px] flex flex-col justify-between min-h-[550px] max-[1024px]:p-[30px_25px] max-[800px]:p-[20px_15px]">
    <div className="flex items-center justify-between mb-[20px]">
      <Badge variant="yellow">{question.category}</Badge>
      <div className={`w-[52px] h-[52px] rounded-full border-[3px] flex items-center justify-center font-[900] text-[1.05rem] ${
        timerSeconds <= 3 ? 'border-red text-red motion-safe:animate-[pulse_0.5s_infinite_alternate]' : 'border-yellow text-yellow'
      }`}><span>{timerSeconds}s</span></div>
    </div>
    <ProgressBar
      label="Question time remaining" valueText={`${timerSeconds} seconds remaining`}
      progress={timeLimitSeconds > 0 ? (timerSeconds / timeLimitSeconds) * 100 : 0}
      color={timerSeconds <= 3 ? 'red' : 'yellow'} height={4} className="mb-[30px]"
    />
    <h2 className="text-[clamp(1.6rem,3.5vw,2.5rem)] leading-[1.35] tracking-[-0.04em] text-white mb-[35px]">{question.text}</h2>
    <div data-game-answers role="group" aria-label={`Question ${question.number} answer options`} className="grid grid-cols-2 gap-[16px] max-[800px]:grid-cols-1">
      {question.options.map((option, index) => (
        <QuestionOptionCard key={option.id} option={option} index={index}
          isSelected={selectedOptionId === option.id} isRevealed={isRevealed}
          isCorrect={option.id === question.correctOptionId} onSelect={onSelect} disabled={disabled}
        />
      ))}
    </div>
  </Card>
);
