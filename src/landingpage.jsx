import React from 'react';
// import { useNavigate } from 'react-router-dom';
import './landingpage.css';

export default function QuizLanding() {
  // const navigate = useNavigate();

  // const handleStartGame = () => {
  //   navigate('/auth');
  // };

  return (
    <div className="quiz-container">
      {/* 1. Grid Background Structure */}
      <div className="grid-bg"></div>

      {/* 2. Soft Colored Ambient Blobs */}
      <div className="bg-blob blob-1"></div>
      <div className="bg-blob blob-2"></div>

      {/* 3. Main Static UI elements */}
      <div className="quiz-content">
        <h1 className="quiz-title-top">Arena</h1>
        
        <h2 className="quiz-title-main">
          <span className="text-interactive">AI Quiz</span>
          {/* <img src="./trancendence.png" className='imgquiz' alt="" /> */}
          <span className="text-basic"> </span>
        </h2>
        
        <p className="quiz-subtitle">
          Explore unlimited quizzes across multiple categories. Our AI generates unique questions in real time based on categories or a PDF you upload, making every game a new challenge.
        </p>
        
        {/* <button className="btn-start" onClick={handleStartGame}> */}
        <button className="btn-start" type="button"> 
          Start
        </button>
      </div>
    </div>
  );
}