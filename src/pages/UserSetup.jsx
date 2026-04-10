import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Phone, CheckCircle, ShieldAlert } from 'lucide-react';
import './UserSetup.css';

const UserSetup = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    mobileNumber: '',
    emergencyContact: '',
    alternateContact: '',
    age: '',
    gender: 'Prefer not to say',
    preferredLanguage: 'English',
    enableSOS: true
  });

  useEffect(() => {
    const savedData = localStorage.getItem('sehatSaathiUser');
    if (savedData) {
      setFormData(JSON.parse(savedData));
    }
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    localStorage.setItem('sehatSaathiUser', JSON.stringify(formData));
    navigate('/symptoms');
  };

  return (
    <div className="setup-page">
      <div className="setup-container card">
        <div className="setup-header">
          <div className="icon-container pulse-anim">
            <User size={32} color="var(--primary-blue)" />
          </div>
          <h2 className="page-title" style={{marginBottom: '0.5rem'}}>User Profile Setup</h2>
          <p className="subtitle">Please fill in your details for personalized medical assistance.</p>
        </div>

        <form onSubmit={handleSubmit} className="setup-form">
          <div className="grid-2">
            <div className="input-group">
              <label htmlFor="fullName">Full Name</label>
              <input 
                type="text" 
                id="fullName" 
                name="fullName" 
                className="input-field" 
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="input-group">
              <label htmlFor="mobileNumber">Mobile Number</label>
              <div className="input-with-icon">
                <Phone size={18} className="input-icon" />
                <input 
                  type="tel" 
                  id="mobileNumber" 
                  name="mobileNumber" 
                  className="input-field pl-10" 
                  placeholder="Your mobile number"
                  value={formData.mobileNumber}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="emergencyContact">Emergency Contact Number</label>
              <div className="input-with-icon">
                <Phone size={18} className="input-icon danger-icon" />
                <input 
                  type="tel" 
                  id="emergencyContact" 
                  name="emergencyContact" 
                  className="input-field pl-10" 
                  placeholder="Primary emergency contact"
                  value={formData.emergencyContact}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="alternateContact">Alternate Emergency Contact</label>
              <div className="input-with-icon">
                <Phone size={18} className="input-icon warning-icon" />
                <input 
                  type="tel" 
                  id="alternateContact" 
                  name="alternateContact" 
                  className="input-field pl-10" 
                  placeholder="Secondary emergency contact"
                  value={formData.alternateContact}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="age">Age</label>
              <input 
                type="number" 
                id="age" 
                name="age" 
                className="input-field" 
                placeholder="Your age"
                value={formData.age}
                onChange={handleChange}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="gender">Gender</label>
              <select 
                id="gender" 
                name="gender" 
                className="input-field"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div className="input-group">
              <label htmlFor="preferredLanguage">Preferred Language</label>
              <select 
                id="preferredLanguage" 
                name="preferredLanguage" 
                className="input-field"
                value={formData.preferredLanguage}
                onChange={handleChange}
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
              </select>
            </div>
          </div>

          <div className="sos-toggle-section">
            <div className="sos-toggle-info">
              <ShieldAlert size={24} color="var(--danger-red)" />
              <div>
                <h4>Enable Emergency SOS Alerts</h4>
                <p>Allow the app to notify your contacts automatically in critical situations.</p>
              </div>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                name="enableSOS"
                checked={formData.enableSOS}
                onChange={handleChange}
              />
              <span className="slider"></span>
            </label>
          </div>

          <button type="submit" className="btn btn-primary submit-btn">
            <CheckCircle size={20} />
            Save and Continue
          </button>
        </form>
      </div>
    </div>
  );
};

export default UserSetup;
