import React from 'react';
import { QuizRoom } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import peopleIcon from '@/assets/people.svg';
import './RoomCard.css';

interface RoomCardProps {
  room: QuizRoom;
  onJoin: (room: QuizRoom) => void;
}

export const RoomCard: React.FC<RoomCardProps> = ({ room, onJoin }) => {
  const isFull = room.currentPlayersCount >= room.maxPlayers;

  return (
    <Card variant="action" className="room-card">
      <div className="room-card-header">
        <Badge variant={room.isPrivate ? 'purple' : 'yellow'} size="sm">
          {room.isPrivate ? 'Private' : 'Public'}
        </Badge>
        <span className="player-count">
          <img src={peopleIcon} alt="" className="people-icon" />
          {room.currentPlayersCount} / {room.maxPlayers}
        </span>
      </div>

      <h3 className="room-title">{room.name}</h3>

      <div className="room-categories">
        <span className="main-cat">{room.category}</span>
        {room.subcategories.slice(0, 2).map((sub, i) => (
          <span key={i} className="sub-cat">• {sub}</span>
        ))}
      </div>

      <div className="room-footer">
        <span className="question-count">{room.questionCount} Questions</span>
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
