import React, { useState } from 'react';
import { PhoneCall, X } from 'lucide-react';
import './EmergencySOSButton.css';

const EmergencySOSButton = () => {
  const [showAlert, setShowAlert] = useState(false);

  const handleSosClick = () => {
    setShowAlert(true);
    // Auto-hide after 5 seconds
    setTimeout(() => {
      setShowAlert(false);
    }, 5000);
  };

  return (
    <>
      <button className="sos-button pulse-anim" onClick={handleSosClick}>
        <PhoneCall size={28} />
        <span>Emergency SOS</span>
      </button>

      {showAlert && (
        <div className="sos-alert-popup">
          <div className="sos-alert-content">
            <button className="close-btn" onClick={() => setShowAlert(false)}>
              <X size={20} />
            </button>
            <div className="sos-icon-large pulse-anim">
              <PhoneCall size={48} color="white" />
            </div>
            <h3>Emergency Alert Triggered!</h3>
            <p>Location will be shared with saved contacts.</p>
          </div>
        </div>
      )}
    </>
  );
};

export default EmergencySOSButton;
