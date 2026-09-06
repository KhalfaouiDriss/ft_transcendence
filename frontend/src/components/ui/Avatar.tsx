import React from 'react';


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
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setHasError(false);
  }, [src]);

  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const sizeClasses = {
    sm: 'w-[32px] h-[32px] text-[0.75rem]',
    md: 'w-[42px] h-[42px] text-[0.9rem]',
    lg: 'w-[56px] h-[56px] text-[1.1rem]',
    xl: 'w-[80px] h-[80px] text-[1.5rem]',
  };

  return (
    <div className={`relative inline-flex items-center justify-center rounded-full shrink-0 ${sizeClasses[size]} ${className}`}>
      {rank !== undefined && (
        <span className="absolute -top-[6px] -left-[6px] bg-yellow text-[#111] text-[0.65rem] font-[900] w-[20px] h-[20px] rounded-full flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
          #{rank}
        </span>
      )}
      {src && !hasError ? (
        <img 
          src={src} 
          alt={name} 
          onError={() => setHasError(true)}
          className="w-full h-full rounded-full object-cover border-[2px] border-yellow" 
        />
      ) : (
        <div className="w-full h-full rounded-full bg-[linear-gradient(135deg,var(--yellow),var(--purple))] text-[#111] font-[800] flex items-center justify-center">
          {initials}
        </div>
      )}
      {isHost && (
        <span className="absolute -bottom-[4px] -right-[4px] text-[0.85rem]" title="Room Host">
          👑
        </span>
      )}
    </div>
  );
};
