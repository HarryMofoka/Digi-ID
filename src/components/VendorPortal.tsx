'use client';

import React, { useState, useEffect } from 'react';
import { useWallet } from '../context/WalletContext';
import { ConsentScope, StreamedAttributeValue } from '../types/identity';
import {
  Building,
  User,
  FileText,
  Clock,
  Send,
  ShieldCheck,
  Database,
  Check,
  AlertCircle,
} from 'lucide-react';

export const VendorPortal: React.FC<{ authenticatedVendorId?: string }> = ({
  authenticatedVendorId,
}) => {
  const { addConsentRequest, availableFields, activeStreams, registries, vendors } = useWallet();

  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    authenticatedVendorId || vendors[0]?.id || 'v-primehire'
  );
  const [citizenId, setCitizenId] = useState<string>('CIT-890712-4084');
  const [selectedFields, setSelectedFields] = useState<string[]>([
    'fullName',
    'degreeTitle',
    'graduationYear',
  ]);
  const [reason, setReason] = useState<string>(
    'Employment credential audit for Senior TS Developer role.'
  );
  const [duration, setDuration] = useState<number>(10);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [streamedData, setStreamedData] = useState<Record<string, StreamedAttributeValue[]>>({});

  useEffect(() => {
    if (authenticatedVendorId) {
      setSelectedVendorId(authenticatedVendorId);
    }
  }, [authenticatedVendorId]);

  const visibleVendors = authenticatedVendorId
    ? vendors.filter(v => v.id === authenticatedVendorId)
    : vendors;
  const activeVendor = vendors.find(v => v.id === selectedVendorId) || visibleVendors[0] || vendors[0];

  const isFieldRegistryConnected = (registryId: string) => {
    const registry = registries.find(r => r.id === registryId);
    return !registry || registry.status === 'CONNECTED';
  };

  const handleFieldToggle = (id: string) => {
    setSubmitError(null);
    setSelectedFields(prev =>
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const selectPredefinedScope = (
    scopeType: 'BACKGROUND_CHECK' | 'MEDICAL_EMERGENCY' | 'LOAN_APPLICATION'
  ) => {
    switch (scopeType) {
      case 'BACKGROUND_CHECK':
        setSelectedFields([
          'fullName',
          'nationalId',
          'degreeTitle',
          'graduationYear',
          'criminalBackground',
        ]);
        setReason('SAPS criminal check and academic audit for employment onboarding.');
        setDuration(15);
        break;
      case 'MEDICAL_EMERGENCY':
        setSelectedFields(['fullName', 'nationalId', 'dateOfBirth', 'citizenStatus']);
        setReason('Critical clinical intake processing. Patient identity validation.');
        setDuration(5);
        break;
      case 'LOAN_APPLICATION':
        setSelectedFields([
          'fullName',
          'nationalId',
          'employmentStatus',
          'creditScore',
          'monthlySalaryRange',
        ]);
        setReason('Credit limit increase eligibility verification.');
        setDuration(30);
        break;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setIsSuccess(false);
    if (selectedFields.length === 0 || !activeVendor) return;

    const scope: ConsentScope = {
      reason,
      durationMinutes: duration,
      fields: selectedFields,
    };

    const result = await addConsentRequest(activeVendor, scope, citizenId);
    if (!result.ok) {
      setSubmitError(result.error ?? 'Failed to dispatch consent request.');
      return;
    }

    setIsSuccess(true);
    setTimeout(() => setIsSuccess(false), 3000);
  };

  const vendorStreams = activeStreams.filter(s => s.vendorName === activeVendor?.name);
  const vendorStreamKey = vendorStreams
    .map(s => `${s.requestId}:${s.streamToken || ''}`)
    .join('|');

  // Fetch ephemeral scoped attributes from server-verified stream channel
  useEffect(() => {
    let cancelled = false;

    async function fetchActiveVendorStreams() {
      const currentStreams = activeStreams.filter(
        s => s.vendorName === activeVendor?.name
      );
      if (currentStreams.length === 0) {
        setStreamedData({});
        return;
      }
      const updates: Record<string, StreamedAttributeValue[]> = {};
      for (const stream of currentStreams) {
        if (!stream.streamToken) continue;
        try {
          const res = await fetch(
            `/api/streams/${encodeURIComponent(stream.streamToken)}`,
            { cache: 'no-store' }
          );
          if (res.ok) {
            const payload = (await res.json()) as {
              ok: boolean;
              attributes?: StreamedAttributeValue[];
            };
            if (payload.ok && Array.isArray(payload.attributes)) {
              updates[stream.requestId] = payload.attributes;
            }
          }
        } catch {
          // Ignore transient network errors
        }
      }
      if (!cancelled) {
        setStreamedData(updates);
      }
    }

    void fetchActiveVendorStreams();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendorStreamKey]);

  return (
    <div className="space-y-5">
      {/* ── REQUEST FORM ── */}
      <div className="bg-white rounded-[20px] border border-neutral-200/60 p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        <h3 className="text-[15px] font-bold text-[#1D1D1F] flex items-center gap-2 mb-1">
          <Building className="w-4 h-4 text-indigo-500" />
          Vendor Data Request
        </h3>
        <p className="text-[12px] text-[#86868B] mb-5">
          Simulate a third-party requesting data from the citizen&apos;s wallet.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Vendor selector / authenticated organization */}
          <div>
            <label className="text-[11px] text-[#86868B] font-medium block mb-1.5">
              {authenticatedVendorId ? 'Authenticated Organization' : 'Requesting Organization'}
            </label>
            <div className={`grid gap-2 ${visibleVendors.length === 1 ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-4'}`}>
              {visibleVendors.map(vendor => (
                <button
                  key={vendor.id}
                  type="button"
                  disabled={Boolean(authenticatedVendorId)}
                  onClick={() => setSelectedVendorId(vendor.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    selectedVendorId === vendor.id
                      ? 'bg-indigo-50/50 border-indigo-300/60 text-[#1D1D1F]'
                      : 'bg-[#F5F5F7] border-neutral-200/60 text-[#86868B] hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold block truncate">{vendor.name}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-md font-medium shrink-0 ${
                        vendor.verified
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/60'
                          : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                      }`}
                    >
                      {vendor.verified ? `Verified · ${vendor.trustScore}%` : `Unverified · ${vendor.trustScore}%`}
                    </span>
                  </div>
                  <span className="text-[9px] font-mono text-[#C7C7CC] block uppercase mt-0.5">
                    {vendor.category}
                  </span>
                </button>
              ))}
            </div>
            {activeVendor && !activeVendor.verified && (
              <p className="mt-2 text-[11px] text-amber-700 bg-amber-50 border border-amber-200/60 rounded-xl px-3 py-2">
                Note: This organization is currently flagged as <strong>Unverified</strong> in the server trust registry. Citizens will see an unverified-vendor security warning on incoming requests.
              </p>
            )}
          </div>

          {/* Presets */}
          <div>
            <label className="text-[11px] text-[#86868B] font-medium block mb-1.5">
              Template Scopes
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'BACKGROUND_CHECK' as const, label: 'Onboarding Audit' },
                { key: 'MEDICAL_EMERGENCY' as const, label: 'Hospital Intake' },
                { key: 'LOAN_APPLICATION' as const, label: 'Bank Finance' },
              ].map(preset => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => selectPredefinedScope(preset.key)}
                  className="text-[11px] px-3 py-1.5 rounded-xl bg-[#F5F5F7] hover:bg-neutral-100 text-[#6E6E73] border border-neutral-200/60 transition-all font-medium"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Citizen ID & Duration */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-[#86868B] font-medium block mb-1">
                Citizen ID (Wallet Address)
              </label>
              <div className="flex items-center gap-2 bg-[#F5F5F7] border border-neutral-200/60 rounded-2xl px-3.5 py-2.5">
                <User className="w-4 h-4 text-[#C7C7CC] shrink-0" />
                <input
                  type="text"
                  value={citizenId}
                  onChange={e => {
                    setCitizenId(e.target.value);
                    setSubmitError(null);
                  }}
                  className="bg-transparent text-[13px] text-[#1D1D1F] placeholder-[#C7C7CC] w-full outline-none"
                  placeholder="CIT-YYYYMM-XXXX"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-[#86868B] font-medium block mb-1">
                Stream Duration
              </label>
              <div className="flex items-center gap-2 bg-[#F5F5F7] border border-neutral-200/60 rounded-2xl px-3.5 py-2.5">
                <Clock className="w-4 h-4 text-[#C7C7CC] shrink-0" />
                <select
                  value={duration}
                  onChange={e => setDuration(Number(e.target.value))}
                  className="bg-transparent text-[13px] text-[#1D1D1F] w-full outline-none cursor-pointer"
                >
                  <option value={2}>2 Minutes</option>
                  <option value={5}>5 Minutes</option>
                  <option value={10}>10 Minutes</option>
                  <option value={15}>15 Minutes</option>
                  <option value={30}>30 Minutes</option>
                </select>
              </div>
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className="text-[11px] text-[#86868B] font-medium block mb-1">
              Purpose for Data Share
            </label>
            <div className="flex items-start gap-2 bg-[#F5F5F7] border border-neutral-200/60 rounded-2xl px-3.5 py-2.5">
              <FileText className="w-4 h-4 text-[#C7C7CC] shrink-0 mt-0.5" />
              <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="bg-transparent text-[13px] text-[#1D1D1F] placeholder-[#C7C7CC] w-full outline-none h-16 resize-none"
                placeholder="Declare why these records are legally required…"
                required
              />
            </div>
          </div>

          {/* Field checklist */}
          <div>
            <label className="text-[11px] text-[#86868B] font-medium block mb-2">
              Data Scopes Requested
            </label>

            <div
              role="group"
              aria-label="Data Scopes Requested"
              className="grid sm:grid-cols-2 gap-1.5 max-h-[200px] overflow-y-auto pr-1 border border-neutral-200/60 rounded-2xl p-3 bg-[#FAFAFA] custom-scrollbar"
            >
              {availableFields.map(field => {
                const isSelected = selectedFields.includes(field.id);
                const registryConnected = isFieldRegistryConnected(field.registryId);
                return (
                  <button
                    key={field.id}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    onClick={() => handleFieldToggle(field.id)}
                    className={`w-full text-left flex items-center gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer select-none text-[11px] ${
                      !registryConnected
                        ? 'bg-red-50/40 border-red-200/60 text-red-500 opacity-75'
                        : isSelected
                        ? 'bg-white border-neutral-200/80 text-[#1D1D1F] shadow-sm'
                        : 'bg-transparent border-transparent text-[#86868B] hover:text-[#6E6E73]'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-all shrink-0 ${
                        isSelected
                          ? 'bg-[#1D1D1F] border-[#1D1D1F] text-white'
                          : 'border-neutral-300 text-transparent'
                      }`}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[4]" />
                    </div>
                    <div className="truncate flex-1">
                      <span className="font-medium block truncate">
                        {field.label}
                        {!registryConnected && (
                          <span className="ml-1.5 text-[9px] text-red-500 font-mono">
                            (DISCONNECTED)
                          </span>
                        )}
                      </span>
                      <span className="text-[8px] text-[#C7C7CC] font-mono uppercase truncate">
                        {field.category}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={selectedFields.length === 0}
            className="w-full py-3 px-4 rounded-2xl bg-[#1D1D1F] hover:bg-[#333336] disabled:opacity-30 disabled:cursor-not-allowed text-[13px] font-semibold text-white shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Send className="w-3.5 h-3.5" />
            Send Authentication Request
          </button>
        </form>

        {submitError && (
          <div
            role="alert"
            className="mt-4 p-3.5 bg-red-50 text-red-700 border border-red-200/60 rounded-2xl text-[12px] flex items-center gap-2 animate-fadeIn"
          >
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {isSuccess && (
          <div className="mt-4 p-3.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-2xl text-[12px] flex items-center gap-2 animate-fadeIn">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            Consent request dispatched to citizen vault {citizenId}.
          </div>
        )}
      </div>

      {/* ── ACTIVE STREAMS (VENDOR VIEW) ── */}
      <div className="bg-white rounded-[20px] border border-neutral-200/60 p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        <h3 className="text-[14px] font-bold text-[#1D1D1F] mb-1">
          Authorized Data Streams
        </h3>
        <p className="text-[11px] text-[#86868B] mb-4">
          Read-only streams currently accessible. No local storage.
        </p>

        {vendorStreams.length > 0 ? (
          <div className="space-y-3">
            {vendorStreams.map((stream) => (
              <div
                key={stream.requestId}
                className="bg-[#F5F5F7] border border-neutral-200/60 rounded-2xl p-4 space-y-3 relative"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[12px] font-bold text-[#1D1D1F]">Stream: ACTIVE</span>
                  </div>
                  <span className="text-[10px] text-[#86868B] font-mono uppercase">
                    Expires: {new Date(stream.expiresAt).toLocaleTimeString()}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-2xl border border-neutral-100 space-y-2">
                  <div className="flex items-center justify-between text-[10px] text-[#86868B] font-mono uppercase border-b border-neutral-100 pb-1.5">
                    <span>Data Field</span>
                    <span>Signed Stream Value</span>
                  </div>
                  {(streamedData[stream.requestId] && streamedData[stream.requestId].length > 0) ? (
                    streamedData[stream.requestId].map(attr => (
                      <div key={attr.fieldId} className="flex items-center justify-between text-[12px]">
                        <span className="text-[#6E6E73] font-medium">{attr.label}</span>
                        <span className="text-indigo-600 font-mono bg-[#F5F5F7] px-2 py-0.5 rounded-lg border border-neutral-200/60 text-[11px]">
                          {attr.valueMasked}
                        </span>
                      </div>
                    ))
                  ) : (
                    stream.fields.map(fieldId => {
                      const field = availableFields.find(f => f.id === fieldId);
                      return (
                        <div key={fieldId} className="flex items-center justify-between text-[12px]">
                          <span className="text-[#6E6E73] font-medium">{field?.label || fieldId}</span>
                          <span className="text-[#86868B] font-mono bg-[#F5F5F7] px-2 py-0.5 rounded-lg border border-neutral-200/60 text-[11px]">
                            Fetching signed stream…
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="flex justify-between items-center text-[10px] text-[#C7C7CC] font-mono">
                  <span>TLS Ephemeral Stream</span>
                  <span className="flex items-center gap-1">
                    <Database className="w-3.5 h-3.5" /> Read-Only
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center bg-[#FAFAFA] rounded-2xl border border-neutral-200/60 border-dashed text-[12px] text-[#86868B] flex flex-col items-center justify-center gap-1.5">
            <Building className="w-6 h-6 text-neutral-200" />
            <span>No active data leases for this organization.</span>
            <span className="text-[#C7C7CC]">Submit a request to trigger a consent check.</span>
          </div>
        )}
      </div>
    </div>
  );
};
