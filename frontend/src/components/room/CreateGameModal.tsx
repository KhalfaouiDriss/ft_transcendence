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
      <form onSubmit={handleSubmit} className="flex flex-col gap-[20px]">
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
        <div className="flex flex-col gap-[10px]">
          <label className="text-[0.82rem] font-[600] text-[#d4d4d8]">Main Category (Select 1)</label>
          <div className="flex flex-wrap gap-[8px]">
            {Object.keys(CATEGORY_MAP).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`p-[8px_14px] rounded-[10px] border bg-white/5 text-[0.82rem] font-[700] transition-all duration-200 cursor-pointer ${
                  selectedCategory === cat 
                    ? 'bg-yellow/15 text-yellow border-yellow' 
                    : 'border-border text-muted hover:bg-white/10 hover:text-white'
                }`}
                onClick={() => handleCategorySelect(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* SUBCATEGORY SELECTOR */}
        <div className="flex flex-col gap-[10px]">
          <label className="text-[0.82rem] font-[600] text-[#d4d4d8]">
            Subcategory (Select 1)
          </label>
          <div className="flex flex-wrap gap-[8px]">
            {CATEGORY_MAP[selectedCategory]?.map((sub) => (
              <button
                key={sub}
                type="button"
                className={`p-[8px_14px] rounded-[10px] border bg-white/5 text-[0.82rem] font-[700] transition-all duration-200 cursor-pointer ${
                  selectedSubcategories.includes(sub)
                    ? 'bg-purple/15 text-purple border-purple'
                    : 'border-border text-muted hover:bg-white/10 hover:text-white'
                }`}
                onClick={() => toggleSubcategory(sub)}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {/* ROOM ACCESSIBILITY */}
        <div className="flex flex-col gap-[10px]">
          <label className="text-[0.82rem] font-[600] text-[#d4d4d8]">Room Type</label>
          <div className="grid grid-cols-2 p-[4px] bg-black/30 rounded-[12px] gap-[4px]">
            <button
              type="button"
              className={`flex items-center justify-center p-[10px] rounded-[9px] text-[0.85rem] font-[700] transition-all duration-200 cursor-pointer ${
                !isPrivate ? 'bg-yellow text-[#111]' : 'bg-transparent text-muted hover:text-white'
              }`}
              onClick={() => setIsPrivate(false)}
            >
              <img src={worldSvg} alt="Public" style={{ width: '16px', marginRight: '6px' }} />
              Public Room
            </button>
            <button
              type="button"
              className={`flex items-center justify-center p-[10px] rounded-[9px] text-[0.85rem] font-[700] transition-all duration-200 cursor-pointer ${
                isPrivate ? 'bg-yellow text-[#111]' : 'bg-transparent text-muted hover:text-white'
              }`}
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
            <div className="flex items-center justify-between p-[12px_16px] rounded-[12px] border border-dashed border-yellow/40 bg-yellow/5 text-[0.88rem] text-muted">
              <span>Room Code: <strong className="text-yellow text-[1.05rem] tracking-[0.1em]">{roomCode}</strong></span>
              <button type="button" className="flex items-center gap-[4px] bg-transparent border-none text-yellow text-[0.8rem] font-[700] cursor-pointer hover:underline" onClick={copyToClipboard}>
                <img src={copySvg} alt="Copy" style={{ width: '16px' }} />
                <span>Copy Code</span>
              </button>
            </div>
          )}
        </div>

        {/* SLIDERS GRID */}
        <div className="grid grid-cols-2 gap-[20px] mt-[5px] max-[550px]:grid-cols-1">
          <div>
            <label className="block text-[0.82rem] text-[#d4d4d8] mb-[8px]">
              Max Players: <strong className="text-yellow">{maxPlayers}</strong> (Max 8)
            </label>
            <input
              type="range"
              min={2}
              max={8}
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
              className="w-full accent-yellow cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-[0.82rem] text-[#d4d4d8] mb-[8px]">
              Questions: <strong className="text-yellow">{questionCount}</strong> (4 - 10)
            </label>
            <input
              type="range"
              min={4}
              max={10}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full accent-yellow cursor-pointer"
            />
          </div>
        </div>

        <div className="flex justify-end gap-[12px] mt-[15px]">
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
