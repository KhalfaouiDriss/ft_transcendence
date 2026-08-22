import React from 'react';
import { QuizRoom } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import peopleIcon from '@/assets/people.svg';

interface RoomCardProps {
  room: QuizRoom;
  onJoin: (room: QuizRoom) => void;
}

export const RoomCard: React.FC<RoomCardProps> = ({ room, onJoin }) => {
  const isFull = room.currentPlayersCount >= room.maxPlayers;

  return (
    <Card variant="action" className="flex flex-col justify-between gap-[14px]">
      <div className="flex items-center justify-between">
        <Badge variant={room.isPrivate ? 'purple' : 'yellow'} size="sm">
          {room.isPrivate ? 'Private' : 'Public'}
        </Badge>
        <span className="inline-flex items-center gap-[6px] text-[0.78rem] text-muted font-[600]">
          <img src={peopleIcon} alt="" className="w-[15px] h-[15px] object-contain brightness-0 invert-[.8]" />
          {room.currentPlayersCount} / {room.maxPlayers}
        </span>
      </div>

      <h3 className="text-[1.15rem] text-white my-[4px]">{room.name}</h3>

      <div className="flex flex-wrap items-center gap-[6px] text-[0.8rem] text-muted">
        <span className="text-yellow font-[700]">{room.category}</span>
        {room.subcategories.slice(0, 2).map((sub, i) => (
          <span key={i}>• {sub}</span>
        ))}
      </div>

      <div className="flex items-center justify-between mt-[10px] pt-[12px] border-t border-border">
        <span className="text-[0.78rem] text-muted">{room.questionCount} Questions</span>
        <Button
          variant={isFull ? 'secondary' : 'primary'}
          size="sm"
          disabled={isFull}
          onClick={() => onJoin(room)}
        >
          {isFull ? 'Full' : 'Join Room →'}
        </Button>
      </div>
    </Card>
  );
};
