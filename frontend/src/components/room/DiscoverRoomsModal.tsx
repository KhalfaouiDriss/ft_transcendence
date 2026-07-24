import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { RoomCard } from '@/components/room/RoomCard';
import { QuizRoom } from '@/types';
import './DiscoverRoomsModal.css';

interface DiscoverRoomsModalProps {
  isOpen: boolean;
  onClose: () => void;
  rooms: QuizRoom[];
  onJoinRoom: (room: QuizRoom) => void;
  onHostNewRoom: () => void;
}
import searchSvg from '@/assets/search_.svg';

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
      room.subcategories.some((sub) => sub.toLowerCase().includes(searchQuery.toLowerCase()));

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
      <div className="discover-rooms-container">
        {/* ACTION / SEARCH BAR */}
        <div className="discover-rooms-toolbar">
          <div className="discover-search-wrap">
            <Input
              placeholder="Search rooms by title, category, or tags..."
              leftIcon={<img src={searchSvg} alt="Search" style={{ width: '18px', opacity: 0.6 }} />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="discover-search-input"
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
        <div className="category-chips">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`chip ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* ROOM COUNTER */}
        <div className="discover-header-meta">
          <Badge variant="eyebrow">
            {filteredRooms.length} {filteredRooms.length === 1 ? 'Room' : 'Rooms'} Live
          </Badge>
        </div>

        {/* ROOMS GRID */}
        {filteredRooms.length > 0 ? (
          <div className="discover-rooms-grid">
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
          <div className="discover-empty-state">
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
