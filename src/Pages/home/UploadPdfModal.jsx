import React, { useMemo, useState } from 'react';
import './UploadPdfModal.css';

const fileTypes = ['.pdf'];

const PdfIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z" />
    <path d="M14 2v5h5" />
    <path d="M9 12h6" />
    <path d="M9 16h6" />
    <path d="M10 8h2" />
  </svg>
);

const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="10" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
);

const MinusIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" />
  </svg>
);

const UploadCloudIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 16v-9" />
    <path d="m8 7 4-4 4 4" />
    <path d="M20 16.5A4.5 4.5 0 0 0 15.5 12H15a6 6 0 1 0-9 5.2" />
    <path d="M7 21h10" />
  </svg>
);

const initialPlayerCount = 4;

export default function UploadPdfModal({ isOpen, onClose }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [players, setPlayers] = useState(initialPlayerCount);

  const selectedFileLabel = useMemo(() => {
    if (!selectedFile) {
      return 'No PDF selected yet';
    }

    return selectedFile.name;
  }, [selectedFile]);

  const handleCreateRoom = () => {
    console.log('Create private PDF room:', {
      file: selectedFile,
      players,
      visibility: 'private',
    });
    onClose();
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="upload-pdf-modal-overlay" role="dialog" aria-modal="true" aria-label="Upload PDF dialog" onClick={onClose}>
      <div className="upload-pdf-modal" onClick={(event) => event.stopPropagation()}>
        <div className="upload-pdf-modal__header">
          <div>
            <p className="upload-pdf-modal__eyebrow">Create Private Room</p>
            <h2>Upload a PDF and build a room around it</h2>
          </div>

          <div className="private-badge">
            <LockIcon />
            <span>Private</span>
          </div>
        </div>

        <div className="upload-pdf-modal__body">
          <section className="upload-pdf-modal__dropzone">
            <div className="section-label">PDF Insertion</div>
            <label className="pdf-dropzone">
              <input
                type="file"
                accept={fileTypes.join(',')}
                onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
              />
              <span className="pdf-dropzone__icon"><PdfIcon /></span>
              <span className="pdf-dropzone__title">Drop your PDF here or browse</span>
              <span className="pdf-dropzone__subtitle">Only PDF files are supported</span>
              <span className="pdf-dropzone__button">Choose File</span>
            </label>
            <div className="pdf-file-name">{selectedFileLabel}</div>
          </section>

          <section className="upload-pdf-modal__details">
            <div className="detail-block">
              <div className="section-label">Minimum Players</div>
              <div className="player-stepper">
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() => setPlayers((value) => Math.max(2, value - 1))}
                  aria-label="Decrease players"
                >
                  <MinusIcon />
                </button>
                <div className="player-count">{players}</div>
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() => setPlayers((value) => Math.min(20, value + 1))}
                  aria-label="Increase players"
                >
                  <PlusIcon />
                </button>
                <span className="player-hint">Recommended: 4+</span>
              </div>
            </div>

            <div className="detail-block detail-block--note">
              <span className="note-icon">i</span>
              <p>
                The room stays private. Players join through a direct invite once the PDF is processed.
              </p>
            </div>
          </section>
        </div>

        <div className="upload-pdf-modal__footer">
          <button type="button" className="upload-pdf-cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="upload-pdf-submit" onClick={handleCreateRoom}>
            <UploadCloudIcon />
            Create Private Room
          </button>
        </div>
      </div>
    </div>
  );
}
