import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Slider } from '@/components/ui/Slider';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { QuizRoom } from '@/types';
import { CategoryService, Category } from '@/services/category.service';
import worldSvg from '@/assets/world.svg';
import lockSvg from '@/assets/lock_.svg';
import copySvg from '@/assets/copy_.svg';

interface CreateGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: (roomData: Partial<QuizRoom>) => void;
}

export const CreateGameModal: React.FC<CreateGameModalProps> = ({
  isOpen,
  onClose,
  onCreateRoom,
}) => {
  const [name, setName] = useState('');
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('Technology');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  const [isPrivate, setIsPrivate] = useState(false);
  const [roomCode, setRoomCode] = useState('CODE-9428');
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [questionCount, setQuestionCount] = useState(6);
  const [error, setError] = useState('');

  // Fetch categories from backend on modal open
  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      setIsLoadingCategories(true);
      try {
        const data = await CategoryService.getRootCategories();
        if (isMounted && data && data.length > 0) {
          setCategories(data);
          // Set initial category and default subcategory if not already set
          setSelectedCategory((prevCat) => {
            const match = data.find((c) => c.name === prevCat) || data[0];
            if (match.subcategories && match.subcategories.length > 0) {
              setSelectedSubcategory(match.subcategories[0].name);
            } else {
              setSelectedSubcategory(null);
            }
            return match.name;
          });
        }
      } catch {
        // Fallback gracefully without logging error to browser console
      } finally {
        if (isMounted) {
          setIsLoadingCategories(false);
        }
      }
    };

    if (isOpen) {
      fetchCategories();
    }

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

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

  const handleCategorySelect = (catName: string) => {
    setSelectedCategory(catName);
    // Find category from backend data and default to its first subcategory
    const catObj = categories.find((c) => c.name === catName);
    if (catObj && catObj.subcategories && catObj.subcategories.length > 0) {
      setSelectedSubcategory(catObj.subcategories[0].name);
    } else {
      setSelectedSubcategory(null);
    }
  };

  const toggleSubcategory = (subName: string) => {
    setSelectedSubcategory(subName);
  };

  const activeCategoryObj = categories.find((c) => c.name === selectedCategory);
  const currentSubcategories = activeCategoryObj?.subcategories || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Lobby name is required');
      return;
    }
    if (!selectedSubcategory) {
      setError('Please select a subcategory');
      return;
    }

    onCreateRoom({
      name,
      category: selectedCategory,
      subcategory: selectedSubcategory,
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

        {/* CATEGORY SELECTOR (RETRIEVED DYNAMICALLY FROM BACKEND) */}
        <div className="flex flex-col gap-[10px]">
          <div className="flex items-center justify-between">
            <label className="text-[0.82rem] font-[600] text-[#d4d4d8]">
              Main Category (Select 1)
            </label>
            {isLoadingCategories && (
              <span role="status" className="text-[0.75rem] text-yellow animate-pulse motion-reduce:animate-none font-medium">
                Loading categories...
              </span>
            )}
          </div>

          <div
            className="flex flex-wrap gap-[8px]"
            role="radiogroup"
            aria-label="Main Category Selection"
            aria-busy={isLoadingCategories}
          >
            {isLoadingCategories && categories.length === 0 ? (
              // Loading skeleton chips
              Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={`cat-skel-${idx}`}
                  aria-hidden="true"
                  className="h-[36px] w-[90px] rounded-[10px] bg-white/5 animate-pulse motion-reduce:animate-none border border-border/40"
                />
              ))
            ) : (
              categories.map((cat) => (
                <Button variant="unstyled" size="custom"
                  key={cat.id || cat.slug || cat.name}
                  type="button"
                  role="radio"
                  aria-checked={selectedCategory === cat.name}
                  className={`p-[8px_14px] rounded-[10px] border text-[0.82rem] font-[700] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow ${
                    selectedCategory === cat.name
                      ? 'bg-yellow/15 text-yellow border-yellow shadow-[0_0_12px_rgba(250,204,21,0.2)]'
                      : 'bg-white/5 border-border text-muted hover:bg-white/10 hover:text-white'
                  }`}
                  onClick={() => handleCategorySelect(cat.name)}
                >
                  {cat.name}
                </Button>
              ))
            )}
          </div>
        </div>

        {/* SUBCATEGORY SELECTOR */}
        <div className="flex flex-col gap-[10px]">
          <label className="text-[0.82rem] font-[600] text-[#d4d4d8]">
            Subcategory (Select 1)
          </label>
          <div
            className="flex flex-wrap gap-[8px]"
            role="radiogroup"
            aria-label="Subcategory Selection"
            aria-busy={isLoadingCategories}
          >
            {isLoadingCategories && categories.length === 0 ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={`subcat-skel-${idx}`}
                  aria-hidden="true"
                  className="h-[36px] w-[100px] rounded-[10px] bg-white/5 animate-pulse motion-reduce:animate-none border border-border/40"
                />
              ))
            ) : currentSubcategories.length > 0 ? (
              currentSubcategories.map((sub) => (
                <Button variant="unstyled" size="custom"
                  key={sub.id || sub.slug || sub.name}
                  type="button"
                  role="radio"
                  aria-checked={selectedSubcategory === sub.name}
                  className={`p-[8px_14px] rounded-[10px] border text-[0.82rem] font-[700] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple ${
                    selectedSubcategory === sub.name
                      ? 'bg-purple/15 text-purple border-purple shadow-[0_0_12px_rgba(139,92,246,0.2)]'
                      : 'bg-white/5 border-border text-muted hover:bg-white/10 hover:text-white'
                  }`}
                  onClick={() => toggleSubcategory(sub.name)}
                >
                  {sub.name}
                </Button>
              ))
            ) : (
              <span className="text-[0.82rem] text-muted italic">
                No subcategories available for this category
              </span>
            )}
          </div>
        </div>

        {/* ROOM ACCESSIBILITY */}
        <div className="flex flex-col gap-[10px]">
          <label className="text-[0.82rem] font-[600] text-[#d4d4d8]">Room Type</label>
          <div className="grid grid-cols-2 p-[4px] bg-black/30 rounded-[12px] gap-[4px]">
            <Button variant="unstyled" size="custom"
              type="button"
              className={`flex items-center justify-center p-[10px] rounded-[9px] text-[0.85rem] font-[700] transition-all duration-200 cursor-pointer ${
                !isPrivate ? 'bg-yellow text-[#111]' : 'bg-transparent text-muted hover:text-white'
              }`}
              onClick={() => setIsPrivate(false)}
              aria-pressed={!isPrivate}
            >
              <img src={worldSvg} alt="Public" style={{ width: '16px', marginRight: '6px' }} />
              Public Room
            </Button>
            <Button variant="unstyled" size="custom"
              type="button"
              className={`flex items-center justify-center p-[10px] rounded-[9px] text-[0.85rem] font-[700] transition-all duration-200 cursor-pointer ${
                isPrivate ? 'bg-yellow text-[#111]' : 'bg-transparent text-muted hover:text-white'
              }`}
              onClick={() => {
                setIsPrivate(true);
                generateCode();
              }}
              aria-pressed={isPrivate}
            >
              <img src={lockSvg} alt="Private" style={{ width: '16px', marginRight: '6px' }} />
              Private Room (Code required)
            </Button>
          </div>

          {isPrivate && (
            <div className="flex items-center justify-between p-[12px_16px] rounded-[12px] border border-dashed border-yellow/40 bg-yellow/5 text-[0.88rem] text-muted">
              <span>Room Code: <strong className="text-yellow text-[1.05rem] tracking-[0.1em]">{roomCode}</strong></span>
              <Button variant="unstyled" size="custom" type="button" className="flex items-center gap-[4px] bg-transparent border-none text-yellow text-[0.8rem] font-[700] cursor-pointer hover:underline" onClick={copyToClipboard}>
                <img src={copySvg} alt="Copy" style={{ width: '16px' }} />
                <span>Copy Code</span>
              </Button>
            </div>
          )}
        </div>

        {/* SLIDERS GRID */}
        <div className="grid grid-cols-2 gap-[20px] mt-[5px] max-[550px]:grid-cols-1">
          <Slider
            label={<>
              Max Players: <strong className="text-yellow">{maxPlayers}</strong> (Max 8)
            </>}
            min={2}
            max={8}
            value={maxPlayers}
            onChange={(e) => setMaxPlayers(Number(e.target.value))}
          />

          <Slider
            label={<>
              Questions: <strong className="text-yellow">{questionCount}</strong> (4 - 10)
            </>}
            min={4}
            max={10}
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
          />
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
