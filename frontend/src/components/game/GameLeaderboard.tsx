import React from 'react';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import type { Player } from '@/types';

export const GameLeaderboard: React.FC<{ players: Player[]; currentUserId?: string }> = ({ players, currentUserId }) => {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  return (
    <Card as="aside" variant="plain" hoverable={false} className="w-[290px] shrink-0 bg-white/5 rounded-[26px] p-[26px_20px] backdrop-blur-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.4)] flex flex-col max-[1024px]:w-full max-[1024px]:max-h-[400px]">
      <div className="pb-[14px] mb-[18px] border-b border-white/10">
        <span className="text-[0.88rem] font-[800] uppercase tracking-[0.08em] text-yellow">Live Ranking ({sortedPlayers.length})</span>
      </div>
      <div className="flex flex-col gap-[12px] max-h-[520px] overflow-y-auto pl-[8px] pr-[4px] py-[8px] custom-scrollbar">
        {sortedPlayers.map((player, index) => {
          const isLeft = Boolean(player.hasLeft);
          return (
            <div key={player.id} className={`w-full relative p-[14px_16px] flex items-center gap-[14px] rounded-[16px] border transition-all overflow-visible ${
              isLeft ? 'border-white/5 bg-zinc-900/60 opacity-50 grayscale'
                : player.id === currentUserId ? 'border-yellow/55 bg-[linear-gradient(135deg,rgba(250,204,21,0.12),rgba(255,255,255,0.04))]'
                  : 'border-border bg-white/5'
            }`}>
              <span className={`absolute -top-[8px] -left-[8px] w-[26px] h-[26px] rounded-full text-[0.76rem] font-[900] flex items-center justify-center z-[5] ${
                isLeft ? 'bg-zinc-700 text-zinc-400 shadow-none' : 'bg-yellow text-[#111] shadow-[0_0_12px_rgba(250,204,21,0.35)]'
              }`}>#{index + 1}</span>
              <div className="relative">
                <Avatar src={player.avatarUrl} name={player.nickname} size="md" />
                {isLeft && <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-zinc-600 rounded-full border-2 border-[#191723]" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <div className={`max-w-[110px] overflow-hidden whitespace-nowrap text-ellipsis text-[0.9rem] font-[800] ${isLeft ? 'text-zinc-400 line-through' : 'text-white'}`}>
                    {player.nickname}
                  </div>
                  {isLeft && <Badge variant="muted" size="custom" className="text-[0.62rem] !font-bold px-1.5 py-0.5 !rounded">LEFT</Badge>}
                </div>
                <div className={`mt-[3px] text-[0.82rem] font-[700] ${isLeft ? 'text-zinc-500' : 'text-yellow'}`}>
                  {player.score.toLocaleString()} PTS
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
