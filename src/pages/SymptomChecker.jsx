import React, { useState } from 'react';
import { Activity, Mic, Search, AlertTriangle, ChevronRight, Stethoscope, HeartPulse } from 'lucide-react';
import { Mistral } from '@mistralai/mistralai';
import symptomCheckerLogo from '../assets/symptom-checker-logo.svg';
import './SymptomChecker.css';

const SymptomChecker = () => {
  const [symptoms, setSymptoms] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState(null);

  const handleSetResults = (resObj) => {
    setResults(resObj);
    try {
      const historyEntry = {
        date: new Date().toISOString(),
        symptoms: symptoms,
        condition: resObj.condition,
        riskLevel: resObj.riskLevel,
        recommendedSpecialist: resObj.recommendedSpecialist,
        nextStepGuidance: resObj.nextSteps
      };
      const existingHistory = JSON.parse(localStorage.getItem('healthHistory') || '[]');
      existingHistory.push(historyEntry);
      localStorage.setItem('healthHistory', JSON.stringify(existingHistory.slice(-50)));
      window.dispatchEvent(new Event('healthHistoryUpdated'));
    } catch (e) {
      console.error("Failed to save health history", e);
    }
  };

  const handleAnalyze = async () => {
    if (!symptoms.trim()) return;
    
    setIsAnalyzing(true);
    
    // Pre-flight check for immediate emergency keywords
    const lowerInput = symptoms.toLowerCase();
    if (
      lowerInput.includes('chest pain') ||
      lowerInput.includes('breathing difficulty') ||
      lowerInput.includes('unconsciousness') ||
      lowerInput.includes('seizure') ||
      lowerInput.includes('severe bleeding')
    ) {
      localStorage.setItem('recommendedSpecialist', 'Cardiologist');
      handleSetResults({
        condition: 'Possible cardiac or emergency condition',
        riskLevel: 'HIGH',
        badgeClass: 'badge-emergency',
        isHighRisk: true,
        carePlan: null,
        recommendedSpecialist: 'Cardiologist',
        nextSteps: 'Visit nearest hospital immediately'
      });
      setIsAnalyzing(false);
      return;
    }

    try {
      const apiKey = import.meta.env.VITE_MISTRAL_API_KEY;
      if (!apiKey || apiKey === 'your_secure_api_key_here') {
        throw new Error("Please configure your VITE_MISTRAL_API_KEY in the .env.local file.");
      }

      const client = new Mistral({ apiKey });

      let age = 'Unknown';
      let gender = 'Unknown';
      let language = 'English';
      
      const savedData = localStorage.getItem('sehatSaathiUser');
      if (savedData) {
        const parsedUser = JSON.parse(savedData);
        age = parsedUser.age || 'Unknown';
        gender = parsedUser.gender || 'Unknown';
        language = parsedUser.preferredLanguage || 'English';
      }

      const prompt = `Patient: ${age}yo ${gender}. Lang: ${language}. Symptoms: "${symptoms}".
Return strictly this short JSON (no markdown/text):
{"condition":"short name","riskLevel":"Low|Medium|High|Emergency","recommendedSpecialist":"short type","nextStepGuidance":"short action in ${language}"}`;

      let chatResponse;
      let attempt = 0;
      let maxRetries = 2;
      
      while (attempt <= maxRetries) {
        try {
          chatResponse = await client.chat.complete({
            model: 'mistral-small-latest',
            messages: [{ role: 'user', content: prompt }],
            responseFormat: { type: 'json_object' },
            maxTokens: 150
          });
          break;
        } catch (err) {
          if ((err.status === 503 || (err.message && err.message.includes('503'))) && attempt < maxRetries) {
            attempt++;
            await new Promise(res => setTimeout(res, 1000 * attempt));
          } else {
            throw err;
          }
        }
      }
      
      const responseText = chatResponse.choices[0].message.content;
      const jsonStart = responseText.indexOf('{');
      const jsonEnd = responseText.lastIndexOf('}') + 1;
      const jsonStr = responseText.substring(jsonStart, jsonEnd);
      const parsedData = JSON.parse(jsonStr);

      let badgeClass = 'badge-low';
      let isHighRisk = false;

      if (parsedData.riskLevel === 'Emergency') {
         badgeClass = 'badge-emergency';
         isHighRisk = true;
      } else if (parsedData.riskLevel === 'High') {
         badgeClass = 'badge-high';
         isHighRisk = true;
      } else if (parsedData.riskLevel === 'Medium') {
         badgeClass = 'badge-medium';
      }

      if (parsedData.recommendedSpecialist) {
        localStorage.setItem('recommendedSpecialist', parsedData.recommendedSpecialist);
      }
      handleSetResults({
        condition: parsedData.condition,
        riskLevel: parsedData.riskLevel,
        badgeClass,
        isHighRisk,
        carePlan: parsedData.carePlan,
        recommendedSpecialist: parsedData.recommendedSpecialist,
        nextSteps: parsedData.nextStepGuidance || (isHighRisk 
          ? 'Call Emergency Services IMMEDIATELY. Do not drive yourself to the hospital.'
          : 'Monitor your symptoms for the next 24-48 hours. If they worsen, consult a doctor.')
      });
    } catch (error) {
      console.warn("Mistral API failed after retries. Falling back to local diagnosis...", error);
      
      const lowerSymptoms = symptoms.toLowerCase();
      let riskLevel = 'Low';
      let badgeClass = 'badge-low';
      let condition = 'Common Cold / Viral Infection';
      let isHighRisk = false;
      let recommendedSpecialist = 'General Physician';
      let nextStepGuidance = 'Monitor your symptoms for the next 24-48 hours. If symptoms persist or worsen, consult a doctor.';
      
      if (lowerSymptoms.includes('chest pain') || lowerSymptoms.includes('breath') || lowerSymptoms.includes('heart')) {
        riskLevel = 'Emergency';
        badgeClass = 'badge-emergency';
        condition = 'Possible Cardiac/Respiratory Event';
        isHighRisk = true;
        recommendedSpecialist = 'Cardiologist / Emergency Medicine';
        nextStepGuidance = 'Call Emergency Services IMMEDIATELY. Do not drive yourself to the hospital.';
      } else if (lowerSymptoms.includes('fever') && lowerSymptoms.includes('headache')) {
        riskLevel = 'Medium';
        badgeClass = 'badge-medium';
        condition = 'Flu / Migraine / Infection';
        recommendedSpecialist = 'General Physician / Neurologist';
        nextStepGuidance = 'Rest, stay hydrated, and seek medical advice if fever stays high.';
      }

      localStorage.setItem('recommendedSpecialist', recommendedSpecialist);
      handleSetResults({
        condition,
        riskLevel,
        badgeClass,
        isHighRisk,
        carePlan: null,
        recommendedSpecialist,
        nextSteps: nextStepGuidance
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="symptom-page">
      <div className="feature-header-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', padding: '1.5rem', backgroundColor: 'var(--card-bg, #fff)', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
        <div style={{ padding: '0.75rem', backgroundColor: 'var(--primary-color, #1e40af)', borderRadius: '50%', display: 'flex' }}>
          <img src={symptomCheckerLogo} alt="Symptom Checker Icon" style={{ width: '32px', height: '32px', filter: 'invert(1)' }} />
        </div>
        <div>
          <h2 className="page-title" style={{ margin: '0 0 0.25rem 0' }}>Symptom Checker</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>AI-powered diagnosis based on your symptoms.</p>
        </div>
      </div>
      
      <div className="symptom-input-card card">
        <div className="card-header">
          <Activity className="header-icon" />
          <h3>Enter Your Symptoms</h3>
        </div>
        
        <textarea 
          className="symptom-textarea" 
          placeholder="Example: fever, severe headache, chest pain with shortness of breath..."
          value={symptoms}
          onChange={(e) => setSymptoms(e.target.value)}
          rows={5}
        ></textarea>
        
        <div className="action-buttons">
          <button className="btn btn-outline" onClick={() => {/* Handle Voice */}}>
            <Mic size={20} />
            Speak Symptoms
          </button>
          <button 
            className="btn btn-primary" 
            onClick={handleAnalyze}
            disabled={isAnalyzing || !symptoms.trim()}
          >
            {isAnalyzing ? (
              <Activity className="spin-anim" size={20} />
            ) : (
              <Search size={20} />
            )}
            Analyze Symptoms
          </button>
        </div>
      </div>

      {results && results.isHighRisk && (
        <div className="emergency-alert-panel pulse-anim" style={{backgroundColor: 'rgba(253, 126, 20, 0.1)', border: '1px solid var(--warning-color)', color: 'var(--text-dark)'}}>
          <AlertTriangle size={32} color="var(--warning-color)"/>
          <div className="alert-content">
            <h4 style={{margin: '0 0 0.25rem 0', fontWeight: 'bold', color: 'var(--warning-color)'}}>Immediate Evaluation Recommended</h4>
            <p style={{margin: 0}}>The provided symptoms suggest you should seek professional medical assessment promptly to ensure your well-being.</p>
          </div>
        </div>
      )}

      {results && (
        <div className="results-dashboard grid-2">
          <div className="card result-card">
            <h4 className="result-label">Possible Condition</h4>
            <div className="result-value condition">
              <Stethoscope className="text-blue" />
              <span>{results.condition}</span>
            </div>
          </div>
          
          <div className="card result-card">
            <h4 className="result-label">Clinical Priority</h4>
            <div className="result-value">
              <span className={`badge ${results.badgeClass} pulse-anim-if-high`}>
                {(() => {
                  const r = results.riskLevel ? results.riskLevel.toLowerCase() : '';
                  if (r === 'emergency') return 'Immediate Evaluation Needed';
                  if (r === 'high') return 'Prompt Assessment Recommended';
                  if (r === 'medium') return 'Routine Consultation Suggested';
                  return 'Self-Care / Observation';
                })()}
              </span>
            </div>
          </div>

          <div className="card result-card">
            <h4 className="result-label">Recommended Specialist</h4>
            <div className="result-value specialist">
              <HeartPulse className="text-blue" />
              <span>{results.recommendedSpecialist}</span>
            </div>
          </div>

          <div className="card result-card">
            <h4 className="result-label">Next-Step Guidance</h4>
            <div className="result-value guidance">
              <p>{results.nextSteps}</p>
            </div>
          </div>

          {results.carePlan && (
            <div className="card result-card col-span-2 full-width-card">
              <h4 className="result-label">Suggested Care Plan</h4>
              <div className="care-plan-content">
                <ChevronRight className="text-blue" />
                <p>{results.carePlan}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SymptomChecker;
