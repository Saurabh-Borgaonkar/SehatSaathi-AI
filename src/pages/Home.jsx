import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, ArrowRight, Sparkles } from 'lucide-react';
import symptomCheckerLogo from '../assets/symptom-checker-logo.svg';
import reportAnalysisLogo from '../assets/report-analysis-logo.svg';
import emergencySosLogo from '../assets/emergency-sos-logo.svg';
import './Home.css';

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="home-dashboard">
      <div className="home-hero">
        <div className="hero-pill pulse-anim">
          <Sparkles size={16} />
          <span>AI-Powered Healthcare</span>
        </div>
        
        <h1 className="welcome-title">
          Welcome to <span className="highlight-text">SehatSaathi AI</span>
        </h1>
        
        <p className="welcome-subtitle">
          Your intelligent medical assistant. Get AI-powered symptom analysis, <br />
          report insights, and emergency help — all in one place.
        </p>

        <div className="hero-action-buttons">
          <button className="btn btn-primary btn-large" onClick={() => navigate('/symptoms')}>
            Get Started <ArrowRight size={18} />
          </button>
          <button className="btn btn-outline btn-large bg-white" onClick={() => navigate('/history')}>
            View History
          </button>
        </div>
      </div>

      <div className="services-section">
        <div className="services-header">
          <h2>How can i assist you?</h2>
          <p>Select a service to get started</p>
        </div>

        <div className="feature-cards-container">
          <div 
            className="feature-card" 
            onClick={() => navigate('/symptoms')}
          >
            <div className="feature-icon-wrapper blue-bg">
              <img src={symptomCheckerLogo} alt="Symptom Checker" className="feature-icon" style={{filter: 'invert(30%) sepia(99%) saturate(1915%) hue-rotate(204deg) brightness(98%) contrast(93%)'}} />
            </div>
            <h3 className="feature-title">Symptom Checker</h3>
            <p className="feature-description">AI-powered diagnosis based on your symptoms with intelligent follow-up questions.</p>
          </div>

          <div 
            className="feature-card" 
            onClick={() => navigate('/reports')}
          >
            <div className="feature-icon-wrapper green-bg">
              <img src={reportAnalysisLogo} alt="Report Analyzer" className="feature-icon" style={{filter: 'invert(52%) sepia(49%) saturate(416%) hue-rotate(99deg) brightness(92%) contrast(93%)'}} />
            </div>
            <h3 className="feature-title">Report Analyzer</h3>
            <p className="feature-description">Upload medical reports and get simplified, easy-to-understand insights instantly.</p>
          </div>

          <div 
            className="feature-card alert-card" 
            onClick={() => navigate('/doctors')}
          >
            <div className="feature-icon-wrapper red-bg">
              <img src={emergencySosLogo} alt="Emergency SOS" className="feature-icon" style={{filter: 'invert(37%) sepia(93%) saturate(1210%) hue-rotate(331deg) brightness(96%) contrast(92%)'}} />
            </div>
            <h3 className="feature-title">Emergency SOS</h3>
            <p className="feature-description">Immediate assistance with nearby hospital routing and emergency contacts.</p>
            <span className="emergency-badge">Emergency</span>
          </div>

          <div 
            className="feature-card" 
            onClick={() => navigate('/history')}
          >
            <div className="feature-icon-wrapper purple-bg">
              <Clock className="feature-icon" color="var(--purple-color, #6f42c1)" size={32} />
            </div>
            <h3 className="feature-title">Health History</h3>
            <p className="feature-description">Your complete medical timeline with past records and health trends.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
