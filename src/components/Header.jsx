import React from 'react';
import { NavLink } from 'react-router-dom';
import { Globe } from 'lucide-react';
import heartbeatLogo from '../assets/heartbeat-logo.svg';
import './Header.css';

const Header = () => {
  return (
    <header className="app-header">
      <div className="header-container">
        <div className="logo-section pulse-anim">
          <img src={heartbeatLogo} alt="SehatSaathi Logo" width="36" height="36" className="brand-logo" />
          <div className="logo-text">
            <h1>SehatSaathi AI</h1>
            <p>Smart Medical Emergency Assistant</p>
          </div>
        </div>

        <nav className="nav-menu">
          <NavLink to="/home" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Home</NavLink>
          <NavLink to="/symptoms" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Symptom Checker</NavLink>
          <NavLink to="/reports" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Report Analyzer</NavLink>
          <NavLink to="/doctors" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Nearby Doctors</NavLink>
          <NavLink to="/history" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Health History</NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Settings</NavLink>
        </nav>

        <div className="language-selector">
          <Globe size={20} className="icon" />
          <select defaultValue="en">
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
        </div>
      </div>
    </header>
  );
};

export default Header;
