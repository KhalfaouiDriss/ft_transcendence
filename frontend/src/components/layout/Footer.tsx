import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

export const Footer: React.FC = () => {
  return (
    <footer className="main-footer">
      <div className="footer-content">
        <div>© 2026 Aitquiz. All rights reserved.</div>
        <div className="footer-links">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms & Policy</Link>
        </div>
      </div>
    </footer>
  );
};
