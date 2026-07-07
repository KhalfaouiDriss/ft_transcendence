import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Game.css';

export default function Game() {
  const navigate = useNavigate();

  // Mock Data
  const players = [
    { id: 1, name: 'hmed', score: 342, avatar: 'H' },
    { id: 2, name: 'lsdasd', score: 342, avatar: 'L' },
    { id: 3, name: 'alex', score: 342, avatar: 'A' },
  ];

  // Adding vibrant color themes for the quiz buttons
  const answers = [
    { id: 1, text: 'answer a', color: 'red' },
    { id: 2, text: 'answer b', color: 'blue' },
    { id: 3, text: 'answer c', color: 'yellow' },
    { id: 4, text: 'answer d', color: 'green' },
  ];

  const handleLeave = () => {
    navigate('/home');
  };

  return (
    <div className="game-wrapper">
      {/* Background Elements to match theme */}
      <div className="grid-bg"></div>
      <div className="bg-blob blob-1"></div>
      <div className="bg-blob blob-2"></div>

      <div className="game-container">
        {/* Top Bar */}
        <div className="game-topbar">
          <button className="leave-game-btn" onClick={handleLeave}>
            leave game
          </button>
        </div>

        {/* Main Content Layout */}
        <div className="game-content">
          
          {/* Left Panel: Scoreboard */}
          <aside className="scoreboard-panel">
            <div className="scoreboard-header">
              <h2>scoreboard</h2>
            </div>
            
            <div className="scoreboard-list">
              <div className="scoreboard-list-header">
                <span className="col-user">user</span>
                <span className="col-score">score</span>
              </div>
              
              <div className="scoreboard-items">
                {players.map((player) => (
                  <div key={player.id} className="score-item">
                    <div className="score-user-info">
                      <div className="score-avatar">{player.avatar}</div>
                      <span className="score-name">{player.name}</span>
                    </div>
                    <div className="score-value">{player.score}</div>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Right Panel: Game Area */}
          <main className="game-main-panel">
            <div className="question-header">
               <div className="question-counter">Question 1 of 10</div>
               <div className="timer-bar-container">
                 <div className="timer-bar-fill"></div>
               </div>
            </div>

            <div className="question-card">
              <h2>What is the core technology used to build this application?</h2>
            </div>
            
            <div className="answers-grid">
              {answers.map((ans) => (
                <button key={ans.id} className={`answer-btn quiz-color-${ans.color}`}>
                  <span className="answer-number">{ans.id}</span>
                  <span className="answer-text">{ans.text}</span>
                </button>
              ))}
            </div>
          </main>

        </div>
      </div>
    </div>
  );
}
