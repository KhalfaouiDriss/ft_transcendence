import React from 'react';
import './Avatar.css';

export interface AvatarProps {
  src?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  rank?: number;
  isHost?: boolean;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name = 'User',
  size = 'md',
  rank,
  isHost,
  className = '',
}) => {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <div className={`avatar-wrapper avatar-${size} ${className}`}>
      {rank !== undefined && <span className="avatar-rank-badge">#{rank}</span>}
      {src ? (
        <img src={src} alt={name} className="avatar-img" />
      ) : (
        <div className="avatar-fallback">{initials}</div>
      )}
      {isHost && <span className="avatar-host-badge" title="Room Host">👑</span>}
    </div>
  );
};
