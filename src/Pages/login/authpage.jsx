import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
// import './AuthPage.css';

export default function AuthPage() {
  const navigate = useNavigate();
  const [isSignIn, setIsSignIn] = useState(true);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    nickname: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log(isSignIn ? "Logging in with:" : "Registering with:", formData);

    if (isSignIn) {
      navigate('/home');
    }
  };

  return (
    <div className="auth-container">
      {/* Shared Landing Page Background Strategy */}
      <div className="grid-bg"></div>
      <div className="bg-blob blob-1"></div>
      <div className="bg-blob blob-2"></div>

      {/* Modernized Authentication Card */}
      <div className={`auth-card ${!isSignIn ? 'auth-card--signup' : ''}`}>
        {/* Navigation Tabs */}
        <div className="auth-tabs">
          <button 
            type="button" 
            className={`tab-btn ${isSignIn ? 'active' : ''}`}
            onClick={() => setIsSignIn(true)}
          >
            SIGN IN
          </button>
          <button 
            type="button" 
            className={`tab-btn ${!isSignIn ? 'active' : ''}`}
            onClick={() => setIsSignIn(false)}
          >
            SIGN UP
          </button>
        </div>

        {/* Dynamic Form Segment */}
        <form onSubmit={handleSubmit} className="auth-form">
          {!isSignIn && (
            <div className="signup-extra-fields signup-animate">
              <div className="signup-name-row">
                <div className="input-group">
                  <div className="input-icon-wrapper">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                  </div>
                  <input
                    type="text"
                    name="firstName"
                    placeholder="First Name"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    required={!isSignIn}
                  />
                </div>

                <div className="input-group">
                  <div className="input-icon-wrapper">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                  </div>
                  <input
                    type="text"
                    name="lastName"
                    placeholder="Last Name"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    required={!isSignIn}
                  />
                </div>
              </div>

              <div className="input-group">
                <div className="input-icon-wrapper">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
                    <path d="m9 12 2 2 4-4"></path>
                  </svg>
                </div>
                <input
                  type="text"
                  name="nickname"
                  placeholder="Nickname"
                  value={formData.nickname}
                  onChange={handleInputChange}
                  required={!isSignIn}
                />
              </div>
            </div>
          )}

          <div className="input-group">
            <div className="input-icon-wrapper">
              {/* User Avatar SVG */}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </div>
            <input 
              type="email" 
              name="email"
              placeholder="Email ID" 
              value={formData.email}
              onChange={handleInputChange}
              required 
            />
          </div>

          <div className="input-group">
            <div className="input-icon-wrapper">
              {/* Lock SVG */}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </div>
            <input 
              type="password" 
              name="password"
              placeholder="Password" 
              value={formData.password}
              onChange={handleInputChange}
              required 
            />
          </div>

          {!isSignIn && (
            <div className="input-group signup-animate">
              <div className="input-icon-wrapper">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
                  <path d="m9 12 2 2 4-4"></path>
                </svg>
              </div>
              <input 
                type="password" 
                name="confirmPassword"
                placeholder="Confirm Password" 
                value={formData.confirmPassword}
                onChange={handleInputChange}
                required={!isSignIn}
              />
            </div>
          )}

          {isSignIn && (
            <div className="form-utilities">
              <label className="remember-me">
                <input type="checkbox" />
                <span>Remember me</span>
              </label>
              <a href="#forgot" className="forgot-link">Forgot Password?</a>
            </div>
          )}

          {/* Action Submission Block */}
          {isSignIn && (
            <button type="button" className="intra-login-btn">
              42 INTRA LOGIN
            </button>
          )}

          <button type="submit" className="auth-submit-btn">
            {isSignIn ? 'LOGIN' : 'CREATE ACCOUNT'}
          </button>
        </form>
      </div>
    </div>
  );
}