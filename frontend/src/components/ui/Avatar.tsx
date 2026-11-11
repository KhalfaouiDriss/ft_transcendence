import React from 'react';

export const getGeneratedAvatarUrl = (seed: string): string =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed.trim() || 'User')}`;

export interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full' | number;
  rank?: number;
  isHost?: boolean;
  className?: string;
  imageClassName?: string;
  borderClassName?: string;
}

function AvatarImage({ src, name, className }: { src?: string | null; name: string; className: string }) {
  const [failedSources, setFailedSources] = React.useState<string[]>([]);
  const fallbackUrl = getGeneratedAvatarUrl(name);
  const primaryUrl = src?.trim();
  const imageUrl = primaryUrl && !failedSources.includes(primaryUrl) ? primaryUrl : fallbackUrl;

  // A local last resort avoids a broken image or retry loop if DiceBear is offline.
  if (failedSources.includes(imageUrl)) {
    const initials = name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'U';
    return (
      <span role="img" aria-label={name}
        className={`${className} bg-[linear-gradient(135deg,var(--yellow),var(--purple))] text-[#111] font-[800] flex items-center justify-center`}>
        {initials}
      </span>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={name}
      className={className}
      onError={() => setFailedSources(previous => previous.includes(imageUrl) ? previous : [...previous, imageUrl])}
    />
  );
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name = 'User',
  size = 'md',
  rank,
  isHost,
  className = '',
  imageClassName = '',
  borderClassName = 'border-[2px] border-yellow',
}) => {
  const sizeClasses = {
    sm: 'w-[32px] h-[32px] text-[0.75rem]',
    md: 'w-[42px] h-[42px] text-[0.9rem]',
    lg: 'w-[56px] h-[56px] text-[1.1rem]',
    xl: 'w-[80px] h-[80px] text-[1.5rem]',
    full: 'w-full h-full',
  };

  return (
    <span style={typeof size === 'number' ? { width: size, height: size } : undefined}
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 ${typeof size === 'number' ? '' : sizeClasses[size]} ${className}`}>
      {rank !== undefined && (
        <span className="absolute -top-[6px] -left-[6px] bg-yellow text-[#111] text-[0.65rem] font-[900] w-[20px] h-[20px] rounded-full flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
          #{rank}
        </span>
      )}
      <AvatarImage key={JSON.stringify([src, name])} src={src} name={name}
        className={`w-full h-full rounded-full object-cover ${borderClassName} ${imageClassName}`} />
      {isHost && (
        <span className="absolute -bottom-[4px] -right-[4px] text-[0.85rem]" title="Room Host">
          👑
        </span>
      )}
    </span>
  );
};
