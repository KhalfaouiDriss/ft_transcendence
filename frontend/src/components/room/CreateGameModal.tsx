import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { QuizRoom } from '@/types';
import worldSvg from '@/assets/world.svg';
import lockSvg from '@/assets/lock_.svg';
import copySvg from '@/assets/copy_.svg';
import './CreateGameModal.css';

interface CreateGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: (roomData: Partial<QuizRoom>) => void;
}

const CATEGORY_MAP: Record<string, string[]> = {
  Technology: ['AI & ML', 'Web Dev', 'Cybersecurity', 'Gadgets', 'Software'],
  Science: ['Physics', 'Chemistry', 'Biology', 'Astronomy', 'Geology'],
  Geography: ['Capitals', 'Flags', 'Landmarks', 'Oceans', 'Maps'],
  History: ['Ancient', 'World Wars', 'Middle Ages', 'Revolutions', 'Monarchs'],
  Programming: ['JavaScript', 'Python', 'Rust', 'Algorithms', 'Databases'],
  Entertainment: ['Movies', 'Gaming', 'Music', 'Series', 'Anime'],
};

export const CreateGameModal: React.FC<CreateGameModalProps> = ({
  isOpen,
  onClose,
  onCreateRoom,
}) => {
  const [name, setName] = useState('');
  const { showToast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<string>('Technology');
  const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>(['AI & ML']);
  const [isPrivate, setIsPrivate] = useState(false);
  const [roomCode, setRoomCode] = useState('CODE-9428');
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [questionCount, setQuestionCount] = useState(6);
  const [error, setError] = useState('');

  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'QUIZ-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setRoomCode(code);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(roomCode);
    showToast('Room code copied to clipboard!', 'success');
  };

  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    // Reset subcategories to first subcategory of newly selected category
    const defaultSub = CATEGORY_MAP[cat]?.[0] || '';
    setSelectedSubcategories([defaultSub]);
  };

  const toggleSubcategory = (sub: string) => {
    setSelectedSubcategories([sub]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Lobby name is required');
      return;
    }

    onCreateRoom({
      name,
      category: selectedCategory,
      subcategories: selectedSubcategories,
      isPrivate,
      code: isPrivate ? roomCode : undefined,
      maxPlayers,
      questionCount,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Multiplayer Game"
      subtitle="Configure your trivia room settings"
      maxWidth="620px"
    >
      <form onSubmit={handleSubmit} className="create-room-form">
        <Input
          label="Lobby Name"
          placeholder="e.g. Master Quiz Champions"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
          error={error}
          required
        />

        {/* CATEGORY SELECTOR */}
        <div className="form-section">
          <label className="section-label">Main Category (Select 1)</label>
          <div className="pills-grid">
            {Object.keys(CATEGORY_MAP).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-btn ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => handleCategorySelect(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* SUBCATEGORY SELECTOR */}
        <div className="form-section">
          <label className="section-label">
            Subcategory (Select 1)
          </label>
          <div className="pills-grid">
            {CATEGORY_MAP[selectedCategory]?.map((sub) => (
              <button
                key={sub}
                type="button"
                className={`pill-btn sub-pill ${selectedSubcategories.includes(sub) ? 'active' : ''}`}
                onClick={() => toggleSubcategory(sub)}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {/* ROOM ACCESSIBILITY */}
        <div className="form-section">
          <label className="section-label">Room Type</label>
          <div className="room-type-toggle">
            <button
              type="button"
              className={`toggle-option ${!isPrivate ? 'active' : ''}`}
              onClick={() => setIsPrivate(false)}
            >
              <img src={worldSvg} alt="Public" style={{ width: '16px', marginRight: '6px' }} />
              Public Room
            </button>
            <button
              type="button"
              className={`toggle-option ${isPrivate ? 'active' : ''}`}
              onClick={() => {
                setIsPrivate(true);
                generateCode();
              }}
            >
              <img src={lockSvg} alt="Private" style={{ width: '16px', marginRight: '6px' }} />
              Private Room (Code required)
            </button>
          </div>

          {isPrivate && (
            <div className="private-code-box">
              <span>Room Code: <strong>{roomCode}</strong></span>
              <button type="button" className="code-gen-btn" onClick={copyToClipboard}>
                <img src={copySvg} alt="Copy" style={{ width: '16px' }} />
                <span>Copy Code</span>
              </button>
            </div>
          )}
        </div>

        {/* SLIDERS GRID */}
        <div className="sliders-grid">
          <div className="slider-group">
            <label>
              Max Players: <strong>{maxPlayers}</strong> (Max 8)
            </label>
            <input
              type="range"
              min={2}
              max={8}
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
            />
          </div>

          <div className="slider-group">
            <label>
              Questions: <strong>{questionCount}</strong> (4 - 10)
            </label>
            <input
              type="range"
              min={4}
              max={10}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="modal-actions">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Create Room →
          </Button>
        </div>
      </form>
    </Modal>
  );
};
