import React, { useState, useRef } from 'react';
import { FileText, Activity, Search, AlertTriangle, ChevronRight, Stethoscope, HeartPulse, UploadCloud } from 'lucide-react';
import { Mistral } from '@mistralai/mistralai';
import * as pdfjsLib from 'pdfjs-dist';
import Tesseract from 'tesseract.js';
import reportAnalysisLogo from '../assets/report-analysis-logo.svg';
import './ReportAnalyzer.css';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

const ReportAnalyzer = () => {
  const [reportText, setReportText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setResults(null);
      setErrorMsg('');
      setReportText('Extracting text from document, please wait...');

      try {
        if (file.type === 'application/pdf') {
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          let fullText = '';
          for (let i = 1; i <= pdf.numPages; i++) {
             const page = await pdf.getPage(i);
             const textContent = await page.getTextContent();
             const pageText = textContent.items.map(item => item.str).join(' ');
             fullText += pageText + '\n';
          }
          setReportText(fullText);
        } else if (file.type.startsWith('image/')) {
          setReportText('Running optical character recognition (OCR) on image, please wait...');
          const result = await Tesseract.recognize(file, 'eng');
          setReportText(result.data.text);
        } else {
          const reader = new FileReader();
          reader.onload = (event) => {
            setReportText(event.target.result);
          };
          reader.onerror = () => {
             setErrorMsg('Failed to read the file. Please paste text directly.');
          };
          reader.readAsText(file);
        }
      } catch (err) {
        console.error("Extraction error: ", err);
        setErrorMsg('Error extracting text. Please paste text directly.');
        setReportText('');
      }
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  const handleAnalyze = async () => {
    if (!reportText.trim()) return;
    
    setIsAnalyzing(true);
    setErrorMsg('');
    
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

const prompt = `Patient: ${age}yo ${gender}. Language: ${language}.
Analyze the following medical report text and securely return ONLY a valid JSON object matching exactly this schema:
{"parameters":[{"name":"Key Parameter (e.g. Hemoglobin)","value":"Detected value","status":"Low|Normal|High","explanation":"Simple meaning of this status"}],"condition":"Primary diagnosis or overall summary","riskLevel":"Low|Medium|High|Emergency","explanation":"Simple explanation of findings in clear ${language} without complex jargon","recommendedSpecialist":"Type of doctor to consult","nextStepGuidance":"Actionable next steps based on report"}

Report Text:
"""
${reportText}
"""`;

      let chatResponse;
      let attempt = 0;
      let maxRetries = 2;
      
      while (attempt <= maxRetries) {
        try {
          chatResponse = await client.chat.complete({
            model: 'mistral-small-latest',
            messages: [{ role: 'user', content: prompt }],
            responseFormat: { type: 'json_object' },
            maxTokens: 250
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

      // Post-Processing: Critical Anomaly Fail-safe Interceptor
      let hasEmergencyOverride = false;
      if (parsedData.parameters && Array.isArray(parsedData.parameters)) {
        parsedData.parameters.forEach(param => {
          const pName = param.name.toLowerCase();
          const pStat = param.status.toLowerCase();
          const valNum = parseFloat(param.value.replace(/[^0-9.]/g, ''));
          
          if (pName.includes('hemoglobin') && pStat === 'low' && valNum < 8.0) hasEmergencyOverride = true;
          if (pName.includes('glucose') && pStat === 'high' && valNum > 300) hasEmergencyOverride = true;
          if (pName.includes('troponin') && pStat !== 'normal') hasEmergencyOverride = true;
          if (pName.includes('platelet') && pStat === 'low' && valNum < 50) hasEmergencyOverride = true;
        });
      }

      const lowerText = reportText.toLowerCase();
      if (lowerText.includes('critical value') || (lowerText.includes('troponin') && lowerText.includes('high'))) {
        hasEmergencyOverride = true;
      }

      if (hasEmergencyOverride) {
        parsedData.riskLevel = 'Emergency';
        parsedData.recommendedSpecialist = 'Emergency Physician';
        parsedData.nextStepGuidance = 'CRITICAL LAB VALUES DETECTED. Call emergency services or visit the nearest hospital emergency department immediately. Do not delay.';
      }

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
      
      const resObj = {
        parameters: parsedData.parameters || [],
        condition: parsedData.condition,
        riskLevel: parsedData.riskLevel,
        badgeClass,
        isHighRisk,
        explanation: parsedData.explanation,
        recommendedSpecialist: parsedData.recommendedSpecialist,
        nextSteps: parsedData.nextStepGuidance
      };
      
      setResults(resObj);
      
      // Save directly to healthHistory
      try {
        const historyEntry = {
          date: new Date().toISOString(),
          symptoms: `Report Upload: ${reportText.substring(0, 50)}...`,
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
      
    } catch (error) {
      console.warn("API failed:", error);
      setErrorMsg("Failed to analyze the report. Please ensure your API key is correct or try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="analyzer-page" style={{padding: '2rem 1rem', maxWidth: '1000px', margin: '0 auto'}}>
      <div className="feature-header-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', padding: '1.5rem', backgroundColor: 'var(--card-bg, #fff)', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
        <div style={{ padding: '0.75rem', backgroundColor: 'var(--success-color, #10b981)', borderRadius: '50%', display: 'flex' }}>
          <img src={reportAnalysisLogo} alt="Report Analysis Icon" style={{ width: '32px', height: '32px', filter: 'invert(1)' }} />
        </div>
        <div>
          <h2 className="page-title" style={{ margin: '0 0 0.25rem 0', textAlign: 'left' }}>Medical Report Analyzer</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Upload medical reports for simplified insights.</p>
        </div>
      </div>
      
      <div className="upload-card card" style={{padding: '2rem', marginBottom: '2rem'}}>
        <div className="card-header border-bottom pb-4 mb-4 flex items-center" style={{display: 'flex', gap: '0.75rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem'}}>
          <FileText className="header-icon text-blue" />
          <h3 style={{margin: 0, fontSize: '1.25rem', fontWeight: 'bold'}}>Submit Medical Report</h3>
        </div>

        <p style={{marginBottom: '1rem', color: 'var(--text-muted)'}}>
          Upload a PDF, JPG, PNG, or TXT file of your blood test / scan results, or paste the text directly below.
        </p>

        <textarea 
          className="report-textarea w-full" 
          placeholder="Paste medical report text here... (e.g. Hemoglobin: 11.2 g/dL, Cholesterol: 165 mg/dL)"
          value={reportText}
          onChange={(e) => { setReportText(e.target.value); setResults(null); }}
          rows={6}
          style={{width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-light)', color: 'var(--text-dark)', marginBottom: '1rem', resize: 'vertical'}}
        ></textarea>
        
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem'}}>
          <div>
            <button 
              className="btn btn-outline" 
              onClick={triggerFileInput}
              style={{display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'transparent', cursor: 'pointer', transition: 'all 0.3s ease'}}
            >
              <UploadCloud size={20} />
              Upload File
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept=".txt,.pdf,.jpg,.jpeg,.png" 
              hidden 
            />
          </div>
          
          <button 
            className="btn btn-primary" 
            onClick={handleAnalyze}
            disabled={isAnalyzing || !reportText.trim()}
            style={{display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem', borderRadius: '8px', backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', cursor: 'pointer'}}
          >
            {isAnalyzing ? (
              <Activity className="spin-anim" size={20} />
            ) : (
              <Search size={20} />
            )}
            {isAnalyzing ? 'Analyzing Extract...' : 'Analyze Report'}
          </button>
        </div>
        
        {errorMsg && (
          <div style={{marginTop: '1rem', color: 'var(--danger-color)', padding: '0.75rem', backgroundColor: 'rgba(220,53,69,0.1)', borderRadius: '8px'}}>
            {errorMsg}
          </div>
        )}
      </div>

      {results && results.isHighRisk && (
        <div className="emergency-alert-panel pulse-anim" style={{display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.5rem', backgroundColor: 'rgba(253,126,20,0.1)', border: '2px solid var(--warning-color)', borderRadius: '12px', color: 'var(--text-dark)', marginBottom: '2rem'}}>
          <AlertTriangle size={36} color="var(--warning-color)"/>
          <div className="alert-content">
            <h4 style={{margin: '0 0 0.5rem 0', fontWeight: 'bold', color: 'var(--warning-color)'}}>Immediate Evaluation Recommended</h4>
            <p style={{margin: 0}}>Your report indicates values that require prompt attention. We advise contacting your healthcare provider or visiting a medical facility.</p>
          </div>
        </div>
      )}

      {results && (
        <div className="results-container">
          {results.parameters && results.parameters.length > 0 && (
            <div className="parameters-section" style={{marginBottom: '2rem'}}>
              <h3 style={{marginBottom: '1rem', color: 'var(--text-dark)', fontSize: '1.25rem', fontWeight: 'bold'}}>Analyzed Lab Parameters</h3>
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem'}}>
                {results.parameters.map((param, idx) => (
                  <div key={idx} className={`param-card`} style={{padding: '1.25rem', borderRadius: '12px', borderLeft: `6px solid ${param.status.toLowerCase() === 'high' ? 'var(--danger-color)' : param.status.toLowerCase() === 'low' ? 'var(--warning-color)' : 'var(--success-color)'}`, backgroundColor: 'var(--card-bg)', boxShadow: 'var(--card-shadow)'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem'}}>
                      <h4 style={{margin: 0, fontWeight: 'bold'}}>{param.name}</h4>
                      <span style={{fontSize: '0.75rem', padding: '0.35rem 0.65rem', borderRadius: '6px', fontWeight: 'bold', backgroundColor: param.status.toLowerCase() === 'high' ? 'rgba(220,53,69,0.1)' : param.status.toLowerCase() === 'low' ? 'rgba(253,126,32,0.1)' : 'rgba(40,167,69,0.1)', color: param.status.toLowerCase() === 'high' ? 'var(--danger-color)' : param.status.toLowerCase() === 'low' ? 'var(--warning-color)' : 'var(--success-color)'}}>
                        {param.status.toUpperCase()}
                      </span>
                    </div>
                    <div style={{fontSize: '1.15rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.5rem'}}>{param.value}</div>
                    <p style={{fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0, lineHeight: '1.5'}}>{param.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

        <div className="results-dashboard" style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem'}}>
          
          <div className="card result-card" style={{padding: '1.5rem', backgroundColor: 'var(--card-bg)', borderRadius: '12px', boxShadow: 'var(--card-shadow)'}}>
            <h4 className="result-label" style={{fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.75rem'}}>Summary Diagnosis</h4>
            <div className="result-value condition" style={{display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.25rem', fontWeight: 'bold'}}>
              <Stethoscope className="text-blue" size={24} color="var(--primary-color)" />
              <span>{results.condition}</span>
            </div>
          </div>
          
          <div className="card result-card" style={{padding: '1.5rem', backgroundColor: 'var(--card-bg)', borderRadius: '12px', boxShadow: 'var(--card-shadow)'}}>
            <h4 className="result-label" style={{fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.75rem'}}>Clinical Priority</h4>
            <div className="result-value">
              <span className={`badge ${results.badgeClass} pulse-anim-if-high`} style={{display: 'inline-block', padding: '0.5rem 1rem', borderRadius: '50px', fontSize: '1rem', fontWeight: 'bold', backgroundColor: results.riskLevel.toLowerCase() === 'emergency' || results.riskLevel.toLowerCase() === 'high' ? 'var(--danger-color)' : results.riskLevel.toLowerCase() === 'medium' ? 'var(--warning-color)' : 'var(--success-color)', color: 'white'}}>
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

          <div className="card result-card" style={{padding: '1.5rem', backgroundColor: 'var(--card-bg)', borderRadius: '12px', boxShadow: 'var(--card-shadow)', gridColumn: '1 / -1'}}>
            <h4 className="result-label" style={{fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.75rem'}}>Simple Explanation</h4>
            <div className="result-value guidance" style={{lineHeight: '1.6'}}>
               <p style={{margin: 0}}>{results.explanation}</p>
            </div>
          </div>

          <div className="card result-card" style={{padding: '1.5rem', backgroundColor: 'var(--card-bg)', borderRadius: '12px', boxShadow: 'var(--card-shadow)'}}>
            <h4 className="result-label" style={{fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.75rem'}}>Recommended Specialist</h4>
            <div className="result-value specialist" style={{display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.1rem', fontWeight: '600'}}>
              <HeartPulse className="text-blue" size={20} color="var(--primary-color)" />
              <span>{results.recommendedSpecialist}</span>
            </div>
          </div>

          <div className="card result-card" style={{padding: '1.5rem', backgroundColor: 'var(--card-bg)', borderRadius: '12px', boxShadow: 'var(--card-shadow)'}}>
            <h4 className="result-label" style={{fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.75rem'}}>Next-Step Guidance</h4>
            <div className="care-plan-content" style={{display: 'flex', gap: '0.75rem'}}>
              <ChevronRight className="text-blue" style={{flexShrink: 0, marginTop: '2px'}} color="var(--primary-color)" />
              <p style={{margin: 0, lineHeight: '1.5'}}>{results.nextSteps}</p>
            </div>
          </div>

        </div>
        </div>
      )}
    </div>
  );
};

export default ReportAnalyzer;
