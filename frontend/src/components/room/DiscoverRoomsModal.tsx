import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { RoomCard } from '@/components/room/RoomCard';
import { QuizRoom } from '@/types';
import searchSvg from '@/assets/search_.svg';
interface DiscoverRoomsModalProps {
  isOpen: boolean;
  onClose: () => void;
  rooms: QuizRoom[];
  onJoinRoom: (room: QuizRoom) => void;
  onHostNewRoom: () => void;
}

export const DiscoverRoomsModal: React.FC<DiscoverRoomsModalProps> = ({
  isOpen,
  onClose,
  rooms,
  onJoinRoom,
  onHostNewRoom,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', ...Array.from(new Set(rooms.map((r) => r.category)))];

  const filteredRooms = rooms.filter((room) => {
    const matchesSearch =
      room.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.subcategory.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'All' || room.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Discover Public Quiz Rooms"
      subtitle="Browse open trivia lobbies, filter by categories, or join live multiplayer games."
      maxWidth="960px"
    >
      <div className="flex flex-col gap-[20px] max-h-[72vh] overflow-y-auto pr-[5px] custom-scrollbar">
        {/* ACTION / SEARCH BAR */}
        <div className="flex items-center justify-between gap-[15px] flex-wrap max-[650px]:flex-col max-[650px]:items-stretch">
          <div className="flex-1 min-w-0 w-full">
            <Input
              aria-label="Search rooms"
              placeholder="Search rooms by title, category, or tags..."
              leftIcon={<img src={searchSvg} alt="Search" style={{ width: '18px', opacity: 0.6 }} />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              inputClassName="!bg-white/5 !border-white/12 text-white"
            />
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => {
              onClose();
              onHostNewRoom();
            }}
          >
            + Host New Room
          </Button>
        </div>

        {/* CATEGORY FILTER CHIPS */}
        <div className="flex items-center gap-[10px] overflow-x-auto pb-[5px] custom-scrollbar">
          {categories.map((cat) => (
            <Button variant="unstyled" size="custom"
              key={cat}
              className={`p-[6px_14px] rounded-[20px] border text-[0.82rem] font-[600] whitespace-nowrap cursor-pointer transition-all duration-200 ${
                selectedCategory === cat 
                  ? 'bg-yellow border-yellow text-[#111] shadow-[0_0_15px_rgba(250,204,21,0.3)]' 
                  : 'bg-white/5 border-white/12 text-muted hover:bg-white/12 hover:text-white'
              }`}
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={selectedCategory === cat}
            >
              {cat}
            </Button>
          ))}
        </div>

        {/* ROOM COUNTER */}
        <div role="status" aria-live="polite" className="flex items-center">
          <Badge variant="eyebrow">
            {filteredRooms.length} {filteredRooms.length === 1 ? 'Room' : 'Rooms'} Live
          </Badge>
        </div>

        {/* ROOMS GRID */}
        {filteredRooms.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-[18px]">
            {filteredRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                onJoin={(r) => {
                  onClose();
                  onJoinRoom(r);
                }}
              />
            ))}
          </div>
        ) : (
          <div className="text-center p-[40px_20px] bg-white/5 border border-dashed border-white/10 rounded-[16px] text-muted flex flex-col items-center gap-[15px]">
            <p>No public quiz rooms found matching "{searchQuery}".</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
            >
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
};
