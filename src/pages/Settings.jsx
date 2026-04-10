import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Globe, Users, ShieldAlert, Trash2, CheckCircle } from 'lucide-react';
import './Settings.css';

const Settings = () => {
  const [settings, setSettings] = useState({
    language: 'English',
    enableSOS: true,
  });
  const [toast, setToast] = useState('');

  useEffect(() => {
    const savedData = localStorage.getItem('sehatSaathiUser');
    if (savedData) {
      const parsed = JSON.parse(savedData);
      setSettings({
        language: parsed.preferredLanguage || 'English',
        enableSOS: parsed.enableSOS !== undefined ? parsed.enableSOS : true
      });
    }
  }, []);

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setSettings(prev => ({ ...prev, language: newLang }));
    updateLocalStorage({ preferredLanguage: newLang });
    showToast('Language updated successfully');
  };

  const handleSOSToggle = () => {
    const newSOS = !settings.enableSOS;
    setSettings(prev => ({ ...prev, enableSOS: newSOS }));
    updateLocalStorage({ enableSOS: newSOS });
    showToast(newSOS ? 'SOS Alerts Enabled' : 'SOS Alerts Disabled');
  };

  const updateLocalStorage = (updates) => {
    const savedData = localStorage.getItem('sehatSaathiUser');
    let parsed = {};
    if (savedData) parsed = JSON.parse(savedData);
    localStorage.setItem('sehatSaathiUser', JSON.stringify({ ...parsed, ...updates }));
  };

  const clearData = () => {
    if (window.confirm("Are you sure you want to clear all stored data? This cannot be undone.")) {
      localStorage.removeItem('sehatSaathiUser');
      setSettings({ language: 'English', enableSOS: true });
      showToast('All stored data cleared');
    }
  };

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <div className="settings-page">
      <div className="settings-header">
        <SettingsIcon size={32} className="text-blue" />
        <h2 className="page-title" style={{marginBottom: 0}}>App Settings</h2>
      </div>

      <div className="settings-panel card">
        {/* Language Option */}
        <div className="settings-item">
          <div className="settings-item-info">
            <Globe className="settings-icon text-blue" />
            <div>
              <h3>Change Language</h3>
              <p>Select your preferred app language</p>
            </div>
          </div>
          <select 
            className="input-field settings-select"
            value={settings.language}
            onChange={handleLanguageChange}
          >
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
          </select>
        </div>

        {/* Update Contacts */}
        <div className="settings-item">
          <div className="settings-item-info">
            <Users className="settings-icon text-blue" />
            <div>
              <h3>Update Emergency Contacts</h3>
              <p>Manage who gets notified during an emergency</p>
            </div>
          </div>
          <button className="btn btn-outline" onClick={() => window.location.href='/setup'}>
            Edit Contacts
          </button>
        </div>

        {/* SOS Toggle */}
        <div className="settings-item">
          <div className="settings-item-info">
            <ShieldAlert className="settings-icon text-danger" />
            <div>
              <h3>Emergency SOS Alerts</h3>
              <p>Enable quick alerts from the floating button</p>
            </div>
          </div>
          <label className="toggle-switch">
            <input 
              type="checkbox" 
              checked={settings.enableSOS}
              onChange={handleSOSToggle}
            />
            <span className="slider"></span>
          </label>
        </div>

        {/* Clear Data */}
        <div className="settings-item border-none">
          <div className="settings-item-info">
            <Trash2 className="settings-icon text-danger" />
            <div>
              <h3>Clear Stored Data</h3>
              <p>Remove all personal data and history</p>
            </div>
          </div>
          <button className="btn btn-danger" onClick={clearData}>
            Clear Data
          </button>
        </div>
      </div>

      {toast && (
        <div className="toast-notification">
          <CheckCircle size={20} />
          {toast}
        </div>
      )}
    </div>
  );
};

export default Settings;
