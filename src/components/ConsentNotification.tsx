'use client';

import React, { useState, useEffect } from 'react';
import { useWallet } from '../context/WalletContext';
import { ShieldAlert, ShieldCheck, Fingerprint, X, Info, Sparkles, Check, Lock } from 'lucide-react';

export const ConsentNotification: React.FC = () => {
  const { requests, approveRequest, denyRequest, availableFields } = useWallet();
  
  // Find the first pending consent request
  const activeRequest = requests.find(r => r.status === 'PENDING');

  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [applyMinimization, setApplyMinimization] = useState<boolean>(true);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [scanState, setScanState] = useState<'IDLE' | 'SCANNING' | 'SUCCESS'>('IDLE');

  // Sync selected fields when request changes or minimization toggles
  useEffect(() => {
    if (!activeRequest) {
      setIsScanning(false);
      setScanProgress(0);
      setScanState('IDLE');
      return;
    }

    const requestedFields = activeRequest.scope.fields;
    if (applyMinimization) {
      // Exclude fields recommended for minimization by AI Privacy Guardian
      const minimized = activeRequest.aiAnalysis.minimizedFields;
      setSelectedFields(requestedFields.filter(f => !minimized.includes(f)));
    } else {
      setSelectedFields(requestedFields);
    }
  }, [activeRequest, applyMinimization]);

  if (!activeRequest) return null;

  const handleFieldToggle = (fieldId: string) => {
    setSelectedFields(prev => 
      prev.includes(fieldId) 
        ? prev.filter(f => f !== fieldId) 
        : [...prev, fieldId]
    );
  };

  const handleApprove = () => {
    setIsScanning(true);
    setScanState('SCANNING');
    setScanProgress(0);
  };

  // Simulate 1.5-second biometric scan
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isScanning && scanState === 'SCANNING') {
      interval = setInterval(() => {
        setScanProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setScanState('SUCCESS');
            
            // Wait 500ms after success, then finalize approval
            setTimeout(() => {
              approveRequest(activeRequest.id, selectedFields);
              setIsScanning(false);
              setScanState('IDLE');
              setScanProgress(0);
            }, 600000 / 1200); // Small delay to appreciate verification state
            
            return 100;
          }
          return prev + 10;
        });
      }, 120); // 1.2 seconds total scan time
    }
    return () => clearInterval(interval);
  }, [isScanning, scanState, activeRequest, selectedFields, approveRequest]);

  const handleDeny = () => {
    denyRequest(activeRequest.id);
  };

  const currentRisk = activeRequest.aiAnalysis;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
      {/* Outer Modal Container */}
      <div className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-zinc-800 flex items-start justify-between bg-zinc-950/50">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-950 text-red-400 border border-red-900 animate-pulse-fast">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span>
              Secure Connection Request
            </span>
            <h3 className="text-xl font-bold text-white mt-2">
              Consent Request: {activeRequest.vendor.name}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-zinc-400 font-mono">
                ID: {activeRequest.id}
              </span>
              <span className="text-zinc-600">•</span>
              <span className="text-xs text-zinc-400 flex items-center gap-1">
                Trust Score: 
                <span className={`font-semibold ${
                  activeRequest.vendor.trustScore >= 90 ? 'text-emerald-400' : 'text-yellow-400'
                }`}>
                  {activeRequest.vendor.trustScore}%
                </span>
              </span>
              {activeRequest.vendor.verified && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] bg-emerald-950/60 text-emerald-400 border border-emerald-900/50">
                  Verified Org
                </span>
              )}
            </div>
          </div>
          <button 
            onClick={handleDeny} 
            className="text-zinc-400 hover:text-white p-1 hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          
          {/* Reason & Lease Duration */}
          <div className="p-3.5 bg-zinc-950 rounded-xl border border-zinc-800/80">
            <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1">
              Requested Authorization Purpose
            </h4>
            <p className="text-sm text-zinc-200 leading-relaxed font-sans">
              &ldquo;{activeRequest.scope.reason}&rdquo;
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-indigo-400">
              <Lock className="w-3.5 h-3.5" />
              <span> Leased ephemeral data transit: <b>{activeRequest.scope.durationMinutes} Minutes</b></span>
            </div>
          </div>

          {/* AI PRIVACY GUARDIAN (AURA SHIELD INTERFACE) */}
          <div className="relative rounded-xl overflow-hidden border border-indigo-500/30 animate-aura-glow p-[1px] bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
            <div className="bg-zinc-900/95 backdrop-blur-md rounded-[11px] p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                  <h4 className="font-bold text-white text-sm tracking-wide">
                    AI Privacy Guardian
                  </h4>
                </div>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-semibold ${
                  currentRisk.riskLevel === 'HIGH' ? 'bg-red-950/80 text-red-400 border border-red-900/60' :
                  currentRisk.riskLevel === 'MEDIUM' ? 'bg-yellow-950/80 text-yellow-400 border border-yellow-900/60' :
                  'bg-emerald-950/80 text-emerald-400 border border-emerald-900/60'
                }`}>
                  Risk footprint: {currentRisk.riskLevel} ({currentRisk.riskScore}/100)
                </span>
              </div>

              {/* AI Audit Alert Warnings */}
              {currentRisk.warnings.length > 0 ? (
                <div className="space-y-2">
                  <div className="text-xs text-amber-400 font-semibold flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>Identified Data Overreach:</span>
                  </div>
                  <ul className="space-y-1.5 pl-5 list-disc text-xs text-zinc-300">
                    {currentRisk.warnings.map((warning, idx) => (
                      <li key={idx} className="leading-normal">{warning}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="text-xs text-emerald-400 flex items-center gap-1.5 py-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>AI Privacy Audit: No privacy violations or overreaches detected.</span>
                </div>
              )}

              {/* Minimized Toggle Option */}
              {currentRisk.minimizedFields.length > 0 && (
                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                  <div className="space-y-0.5 pr-2">
                    <span className="text-xs font-semibold text-white block">
                      Apply AI Data Minimization
                    </span>
                    <span className="text-[10px] text-zinc-400 block leading-snug">
                      Automatically mask or uncheck high-risk fields ({currentRisk.minimizedFields.length} recommended)
                    </span>
                  </div>
                  <button
                    onClick={() => setApplyMinimization(!applyMinimization)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      applyMinimization ? 'bg-indigo-500' : 'bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        applyMinimization ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Requested Data Fields Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Requested Transit Fields ({selectedFields.length} of {activeRequest.scope.fields.length} selected)
              </h4>
              <span className="text-[10px] text-zinc-500 font-mono italic">
                Data masked until transmitted
              </span>
            </div>
            
            <div className="space-y-2">
              {activeRequest.scope.fields.map(fieldId => {
                const field = availableFields.find(f => f.id === fieldId);
                if (!field) return null;
                const isSelected = selectedFields.includes(fieldId);
                const isRecommendedMin = currentRisk.minimizedFields.includes(fieldId);

                return (
                  <div 
                    key={fieldId}
                    onClick={() => handleFieldToggle(fieldId)}
                    className={`flex items-start justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-zinc-900 border-zinc-700 hover:border-zinc-600' 
                        : 'bg-zinc-950/40 border-zinc-900/60 opacity-60 hover:opacity-85 hover:border-zinc-800'
                    } ${isRecommendedMin && isSelected && applyMinimization ? 'border-amber-900/50' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        <div className={`w-4 h-4 rounded flex items-center justify-center border transition-all ${
                          isSelected 
                            ? 'bg-indigo-600 border-indigo-500 text-white' 
                            : 'border-zinc-700 text-transparent'
                        }`}>
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-white block">
                          {field.label}
                          {isRecommendedMin && (
                            <span className="ml-2 inline-flex text-[9px] px-1 rounded bg-amber-950 text-amber-400 border border-amber-900/40">
                              Excessive
                            </span>
                          )}
                        </span>
                        <span className="text-xs text-zinc-400 block mt-0.5">
                          {field.description}
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-right pl-4">
                      <span className="text-xs font-mono bg-zinc-950 px-2 py-1 rounded text-zinc-300 block select-all">
                        {field.valueMasked}
                      </span>
                      <span className="text-[9px] text-zinc-500 block mt-1 font-mono uppercase">
                        {field.category}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="p-5 border-t border-zinc-800 bg-zinc-950/50 flex gap-3">
          <button
            onClick={handleDeny}
            className="flex-1 py-3 px-4 rounded-xl border border-zinc-800 text-sm font-semibold text-zinc-300 hover:text-white hover:bg-zinc-900 hover:border-zinc-700 transition-all focus:outline-none"
          >
            Deny Access
          </button>
          
          <button
            onClick={handleApprove}
            disabled={selectedFields.length === 0}
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-sm font-semibold text-white shadow-lg hover:shadow-indigo-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all focus:outline-none flex items-center justify-center gap-2"
          >
            <Fingerprint className="w-4 h-4" />
            Approve via Biometrics
          </button>
        </div>

        {/* STEP-UP BIOMETRICS SCANNER SIMULATION OVERLAY */}
        {isScanning && (
          <div className="absolute inset-0 bg-zinc-950/95 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 animate-fadeIn">
            <div className="relative w-48 h-48 rounded-full border border-zinc-800 flex items-center justify-center bg-zinc-900/50 shadow-2xl">
              
              {/* Spinning scanning light ring */}
              <div className="absolute inset-0 rounded-full border-2 border-indigo-500/10 border-t-indigo-500 animate-spin"></div>
              
              {/* Scanner Grid Lines */}
              <div className="absolute w-[80%] h-[80%] rounded-full overflow-hidden border border-zinc-800 opacity-20">
                <div className="w-full h-1 bg-indigo-500 animate-scanner"></div>
              </div>
              
              {/* Scanner Icon */}
              {scanState === 'SCANNING' ? (
                <Fingerprint className="w-20 h-20 text-indigo-400 animate-pulse" />
              ) : (
                <ShieldCheck className="w-20 h-20 text-emerald-400" />
              )}
            </div>

            <div className="mt-8 text-center space-y-2 max-w-xs">
              <h4 className="text-lg font-bold text-white">
                {scanState === 'SCANNING' ? 'Biometric Authentication' : 'Authentication Success'}
              </h4>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                {scanState === 'SCANNING' 
                  ? 'Verifying FaceID/Fingerprint step-up signature against local secure enclave secure keys...' 
                  : 'Transit authorized. Digital keys signed and ephemeral channel established.'}
              </p>
              
              {scanState === 'SCANNING' ? (
                <div className="w-full bg-zinc-800 rounded-full h-1.5 mt-4 overflow-hidden">
                  <div 
                    className="bg-indigo-500 h-1.5 rounded-full transition-all duration-150" 
                    style={{ width: `${scanProgress}%` }}
                  ></div>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-950 text-emerald-400 text-xs font-mono mt-4 border border-emerald-900/50">
                  <Check className="w-3.5 h-3.5" /> SECURE SIGNATURE SENT
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
