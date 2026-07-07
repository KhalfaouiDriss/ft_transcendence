import React, { useMemo, useState } from 'react';
import './CreateRoomModal.css';

const categories = [
  {
    id: 'science',
    label: 'Science',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M10 2h4" />
        <path d="M12 2v6l4.5 7.5A4 4 0 0 1 13 22h-2a4 4 0 0 1-3.5-6.5L12 8" />
        <path d="M8 14h8" />
      </svg>
    ),
    subcategories: ['Physics', 'Biology', 'Medicine', 'Chemistry', 'Astronomy', 'Ecology'],
  },
  {
    id: 'tech',
    label: 'Tech',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect x="4" y="4" width="16" height="12" rx="2" />
        <path d="M8 20h8" />
        <path d="M12 16v4" />
        <path d="M8 8h8" />
      </svg>
    ),
    subcategories: ['Frontend', 'Backend', 'AI', 'Cybersecurity', 'Cloud', 'DevOps'],
  },
  {
    id: 'history',
    label: 'History',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 3H20v18H6.5A2.5 2.5 0 0 0 4 23.5V5.5A2.5 2.5 0 0 1 6.5 3Z" />
        <path d="M9 7h7" />
        <path d="M9 11h7" />
      </svg>
    ),
    subcategories: ['Ancient', 'Medieval', 'Modern', 'World Wars', 'Renaissance', 'Empires'],
  },
  {
    id: 'culture',
    label: 'Pop Culture',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 3l2.2 5.3L20 9l-4 3.6L17.2 18 12 15l-5.2 3 1.2-5.4L4 9l5.8-.7L12 3Z" />
      </svg>
    ),
    subcategories: ['Movies', 'Music', 'Celebrities', 'Anime', 'Streaming', 'Memes'],
  },
  {
    id: 'sports',
    label: 'Sports',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.5 8.5 8 10l2 3-1.5 7" />
        <path d="m20.5 8.5-4.5 1.5-2 3 1.5 7" />
        <path d="M8 10h8" />
      </svg>
    ),
    subcategories: ['Football', 'Basketball', 'Tennis', 'Formula 1', 'Olympics', 'Esports'],
  },
  {
    id: 'art',
    label: 'Art',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 3a9 9 0 1 0 9 9c0-1.1-1-1.6-1.8-1.1L16 13a3 3 0 0 1-4-4l1.6-2.8C13.8 4.4 13.1 3 12 3Z" />
        <circle cx="8" cy="9" r="1" />
        <circle cx="6.5" cy="13" r="1" />
      </svg>
    ),
    subcategories: ['Painting', 'Sculpture', 'Design', 'Photography', 'Architecture', 'Cinema'],
  },
];

const initialPlayers = 4;

export default function CreateRoomModal({ isOpen, onClose, onCreateRoom }) {
  const [selectedCategoryId, setSelectedCategoryId] = useState(categories[0].id);
  const [selectedSubcategory, setSelectedSubcategory] = useState(categories[0].subcategories[0]);
  const [players, setPlayers] = useState(initialPlayers);
  const [isPublic, setIsPublic] = useState(true);

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === selectedCategoryId) ?? categories[0],
    [selectedCategoryId],
  );

  const handleCategorySelect = (category) => {
    setSelectedCategoryId(category.id);
    setSelectedSubcategory(category.subcategories[0]);
  };

  const handleCreateRoom = () => {
    console.log('Create room:', {
      category: selectedCategoryId,
      subcategory: selectedSubcategory,
      players,
      visibility: isPublic ? 'public' : 'private',
    });
    if (onCreateRoom) {
      onCreateRoom();
    } else {
      onClose();
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="create-room-modal-overlay" role="dialog" aria-modal="true" aria-label="Create room dialog" onClick={onClose}>
      <div className="create-room-modal" onClick={(event) => event.stopPropagation()}>
        <div className="create-room-modal__header">
          <div>
            <p className="create-room-modal__eyebrow">Create Standard Room</p>
            <h2>Set the foundation for your multiplayer experience</h2>
          </div>

          <button
            type="button"
            className="visibility-toggle"
            onClick={() => setIsPublic((value) => !value)}
            aria-label="Toggle room visibility"
          >
            <span className={`visibility-toggle__label ${isPublic ? 'active' : ''}`}>Public</span>
            <span className="visibility-toggle__track">
              <span className={`visibility-toggle__thumb ${isPublic ? 'public' : 'private'}`} />
            </span>
            <span className={`visibility-toggle__label ${!isPublic ? 'active' : ''}`}>Private</span>
          </button>
        </div>

        <div className="create-room-modal__body">
          <section className="create-room-modal__categories">
            <div className="section-label">Select Category</div>
            <div className="category-grid">
              {categories.map((category) => {
                const isActive = category.id === selectedCategoryId;

                return (
                  <button
                    key={category.id}
                    type="button"
                    className={`category-card ${isActive ? 'active' : ''}`}
                    onClick={() => handleCategorySelect(category)}
                  >
                    <span className="category-card__icon">{category.icon}</span>
                    <span className="category-card__label">{category.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="create-room-modal__details">
            <div className="detail-block">
              <div className="section-label">Sub-categories</div>
              <select
                className="subcategory-select"
                value={selectedSubcategory}
                onChange={(event) => setSelectedSubcategory(event.target.value)}
              >
                {selectedCategory.subcategories.map((subcategory) => (
                  <option key={subcategory} value={subcategory}>
                    {subcategory}
                  </option>
                ))}
              </select>
            </div>

            <div className="detail-block">
              <div className="section-label">Minimum Players</div>
              <div className="player-stepper">
                <button 
                  type="button"
                  className="stepper-btn"
                  onClick={() => setPlayers((value) => Math.max(2, value - 1))}
                  aria-label="Decrease players"
                >
                  −
                </button>
                <div className="player-count">{players}</div>
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() => setPlayers((value) => Math.min(8, value + 1))}
                  aria-label="Increase players"
                >
                  +
                </button>
                <span className="player-hint">Recommended: 4+</span>
              </div>
            </div>

            <div className="detail-block detail-block--note">
              <span className="note-icon">i</span>
              <p>
                {isPublic
                  ? 'Public rooms appear in the global lobby for anyone to join.'
                  : 'Private rooms require a direct invite link.'}
              </p>
            </div>
          </section>
        </div>

        <div className="create-room-modal__footer">
          <button type="button" className="create-room-cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="create-room-submit" onClick={handleCreateRoom}>
            Create Room
            <span className="submit-icon">✦</span>
          </button>
        </div>
      </div>
    </div>
  );
}
