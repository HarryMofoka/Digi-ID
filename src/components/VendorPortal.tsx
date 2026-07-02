'use client';

import React, { useState } from 'react';
import { useWallet } from '../context/WalletContext';
import { Vendor, ConsentScope } from '../types/identity';
import { Building, User, FileText, Clock, Send, ShieldCheck, Database, Check } from 'lucide-react';

const mockVendors: Vendor[] = [
  { id: 'v-primehire', name: 'PrimeHire Recruiters', category: 'EMPLOYER', trustScore: 92, verified: true },
  { id: 'v-metrohosp', name: 'Metro General Hospital', category: 'HOSPITAL', trustScore: 98, verified: true },
  { id: 'v-capitalbk', name: 'Capital Trust Bank', category: 'FINANCIAL', trustScore: 95, verified: true },
  { id: 'v-securedrv', name: 'SecureDrive Insurance', category: 'OTHER', trustScore: 89, verified: false }
];

export const VendorPortal: React.FC = () => {
  const { addConsentRequest, availableFields, activeStreams, requests } = useWallet();

  const [selectedVendorId, setSelectedVendorId] = useState<string>(mockVendors[0].id);
  const [citizenId, setCitizenId] = useState<string>('CIT-890712-4084'); // Pre-fill with our citizen
  const [selectedFields, setSelectedFields] = useState<string[]>(['fullName', 'degreeTitle', 'graduationYear']);
  const [reason, setReason] = useState<string>('Employment credential audit for Senior TS Developer role.');
  const [duration, setDuration] = useState<number>(10); // 10 minutes default
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  const activeVendor = mockVendors.find(v => v.id === selectedVendorId) || mockVendors[0];

  const handleFieldToggle = (id: string) => {
    setSelectedFields(prev => 
      prev.includes(id) 
        ? prev.filter(f => f !== id) 
        : [...prev, id]
    );
  };

  const selectPredefinedScope = (scopeType: 'BACKGROUND_CHECK' | 'MEDICAL_EMERGENCY' | 'LOAN_APPLICATION') => {
    switch (scopeType) {
      case 'BACKGROUND_CHECK':
        setSelectedFields(['fullName', 'nationalId', 'degreeTitle', 'graduationYear', 'criminalBackground']);
        setReason('SAPS criminal check and academic audit for employment onboarding.');
        setDuration(15);
        break;
      case 'MEDICAL_EMERGENCY':
        setSelectedFields(['fullName', 'nationalId', 'dateOfBirth', 'citizenStatus']);
        setReason('Critical clinical intake processing. Patient identity validation.');
        setDuration(5);
        break;
      case 'LOAN_APPLICATION':
        setSelectedFields(['fullName', 'nationalId', 'employmentStatus', 'creditScore', 'monthlySalaryRange']);
        setReason('Credit limit increase eligibility verification.');
        setDuration(30);
        break;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFields.length === 0) return;

    const scope: ConsentScope = {
      reason,
      durationMinutes: duration,
      fields: selectedFields
    };

    addConsentRequest(activeVendor, scope);
    setIsSuccess(true);
    setTimeout(() => setIsSuccess(false), 3000);
  };

  // Filter requests that are active or completed for this vendor
  const vendorStreams = activeStreams.filter(s => s.vendorName === activeVendor.name);

  return (
    <div className="space-y-6">
      
      {/* VENDOR CONFIG & GENERATOR */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
          <Building className="w-5 h-5 text-indigo-400" />
          Vendor Data Requester Portal
        </h3>
        <p className="text-xs text-zinc-400 mb-5">
          Simulate a third-party organization requesting data from the citizen&apos;s wallet.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Vendor Selector */}
          <div>
            <label className="text-[10px] text-zinc-500 font-mono block uppercase mb-1.5">
              Select Requesting Organization
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {mockVendors.map(vendor => (
                <button
                  key={vendor.id}
                  type="button"
                  onClick={() => setSelectedVendorId(vendor.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    selectedVendorId === vendor.id
                      ? 'bg-indigo-950/40 border-indigo-500 text-white'
                      : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <span className="text-xs font-bold block truncate">{vendor.name}</span>
                  <span className="text-[9px] font-mono text-zinc-500 block uppercase mt-1">
                    {vendor.category}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Presets */}
          <div>
            <label className="text-[10px] text-zinc-500 font-mono block uppercase mb-1.5">
              Template Scopes (Quick Setup)
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => selectPredefinedScope('BACKGROUND_CHECK')}
                className="text-[10px] px-2.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-900 text-zinc-300 border border-zinc-800 transition-all"
              >
                Onboarding Audit Preset
              </button>
              <button
                type="button"
                onClick={() => selectPredefinedScope('MEDICAL_EMERGENCY')}
                className="text-[10px] px-2.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-900 text-zinc-300 border border-zinc-800 transition-all"
              >
                Hospital Intake Preset
              </button>
              <button
                type="button"
                onClick={() => selectPredefinedScope('LOAN_APPLICATION')}
                className="text-[10px] px-2.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-900 text-zinc-300 border border-zinc-800 transition-all"
              >
                Bank Finance Preset
              </button>
            </div>
          </div>

          {/* Citizen ID & Duration */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] text-zinc-500 font-mono block uppercase mb-1">
                Citizen ID (Wallet Address)
              </label>
              <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5">
                <User className="w-4 h-4 text-zinc-500 shrink-0" />
                <input
                  type="text"
                  value={citizenId}
                  onChange={(e) => setCitizenId(e.target.value)}
                  className="bg-transparent text-xs text-white placeholder-zinc-500 w-full outline-none"
                  placeholder="CIT-YYYYMM-XXXX"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-zinc-500 font-mono block uppercase mb-1">
                Stream Duration (Minutes)
              </label>
              <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5">
                <Clock className="w-4 h-4 text-zinc-500 shrink-0" />
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="bg-transparent text-xs text-white w-full outline-none cursor-pointer"
                >
                  <option value={2} className="bg-zinc-950">2 Minutes (Short Demo)</option>
                  <option value={5} className="bg-zinc-950">5 Minutes</option>
                  <option value={10} className="bg-zinc-950">10 Minutes</option>
                  <option value={15} className="bg-zinc-950">15 Minutes</option>
                  <option value={30} className="bg-zinc-950">30 Minutes</option>
                </select>
              </div>
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className="text-[10px] text-zinc-500 font-mono block uppercase mb-1">
              Purpose for Data Share (Publicly Logged)
            </label>
            <div className="flex items-start gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5">
              <FileText className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="bg-transparent text-xs text-white placeholder-zinc-500 w-full outline-none h-16 resize-none custom-scrollbar"
                placeholder="Declare why these records are legally required under privacy guidelines..."
                required
              />
            </div>
          </div>

          {/* Field Selection Checklist */}
          <div>
            <label className="text-[10px] text-zinc-500 font-mono block uppercase mb-2">
              Select Specific Data Scopes Requested
            </label>
            
            <div className="grid sm:grid-cols-2 gap-2 max-h-[200px] overflow-y-auto pr-1 border border-zinc-800/80 rounded-xl p-3 bg-zinc-950/40 custom-scrollbar">
              {availableFields.map(field => {
                const isSelected = selectedFields.includes(field.id);
                return (
                  <div
                    key={field.id}
                    onClick={() => handleFieldToggle(field.id)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border transition-all cursor-pointer select-none text-[11px] ${
                      isSelected
                        ? 'bg-zinc-900 border-zinc-700 text-white'
                        : 'bg-zinc-950/40 border-transparent text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    <div className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-all ${
                      isSelected 
                        ? 'bg-indigo-600 border-indigo-500 text-white' 
                        : 'border-zinc-800 text-transparent'
                    }`}>
                      <Check className="w-2.5 h-2.5 stroke-[4]" />
                    </div>
                    <div className="truncate">
                      <span className="font-semibold block truncate">{field.label}</span>
                      <span className="text-[8px] text-zinc-500 font-mono uppercase truncate">{field.category}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={selectedFields.length === 0}
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white shadow-lg hover:shadow-indigo-500/10 transition-all flex items-center justify-center gap-2"
          >
            <Send className="w-3.5 h-3.5" />
            Send Authentication Request
          </button>
        </form>

        {isSuccess && (
          <div className="mt-4 p-3 bg-emerald-950/80 text-emerald-400 border border-emerald-900 rounded-xl text-xs flex items-center gap-2 animate-fadeIn">
            <ShieldCheck className="w-4 h-4" />
            Consent request successfully dispatched to citizen vault {citizenId}.
          </div>
        )}
      </div>

      {/* VENDOR VIEW OF ACTIVE DATA STREAMS */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
        <h3 className="text-base font-bold text-white mb-1">
          Authorized Data Streams
        </h3>
        <p className="text-xs text-zinc-400 mb-4">
          Records currently accessible to this organization. These are read-only streams. No local storage is allowed.
        </p>

        {vendorStreams.length > 0 ? (
          <div className="space-y-3">
            {vendorStreams.map((stream, idx) => (
              <div 
                key={idx}
                className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3 relative"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                    <span className="text-xs font-bold text-white">Stream: ACTIVE</span>
                  </div>
                  <span className="text-[10px] text-zinc-500 font-mono uppercase">
                    Lease Ends: {new Date(stream.expiresAt).toLocaleTimeString()}
                  </span>
                </div>

                <div className="p-3 bg-zinc-900 rounded-lg border border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono uppercase border-b border-zinc-800 pb-1.5">
                    <span>Data Field</span>
                    <span>Received Masked Value</span>
                  </div>
                  {stream.fields.map(fieldId => {
                    const field = availableFields.find(f => f.id === fieldId);
                    return (
                      <div key={fieldId} className="flex items-center justify-between text-xs">
                        <span className="text-zinc-400 font-medium">{field?.label}</span>
                        <span className="text-indigo-400 font-mono bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800/50">
                          {field?.valueMasked}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-between items-center text-[10px] text-zinc-500 font-mono">
                  <span>SSL/TLS Ephemeral Stream</span>
                  <span className="flex items-center gap-1">
                    <Database className="w-3.5 h-3.5 text-zinc-600" /> Read-Only Cache-Free
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center bg-zinc-950/40 rounded-xl border border-zinc-800 border-dashed text-xs text-zinc-500 flex flex-col items-center justify-center space-y-1.5">
            <Building className="w-6 h-6 text-zinc-700" />
            <span>No active data leases for this organization.</span>
            <span>Submit a request to trigger a citizen consent check.</span>
          </div>
        )}
      </div>

    </div>
  );
};
