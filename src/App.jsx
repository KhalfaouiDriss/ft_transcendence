import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Landingpage from './landingpage.jsx';
import AuthPage from './Pages/login/authpage.jsx';
import Home from './Pages/home/home.jsx';
import Game from './Pages/game/Game.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landingpage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/home" element={<Home />} />
      <Route path="/game" element={<Game />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}