import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-border py-[35px] px-[20px] text-muted w-full">
      <div className="max-w-[1200px] mx-auto flex justify-between items-center gap-[20px] flex-wrap max-[800px]:flex-col max-[800px]:items-start">
        <div>© 2026 Aitquiz. All rights reserved.</div>
        <div className="flex gap-[25px]">
          <Link to="/privacy" className="text-muted no-underline text-[0.9rem] transition-colors duration-200 hover:text-yellow">Privacy</Link>
          <Link to="/terms" className="text-muted no-underline text-[0.9rem] transition-colors duration-200 hover:text-yellow">Terms & Policy</Link>
        </div>
      </div>
    </footer>
  );
};
