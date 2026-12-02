'use client';

import React, { useState } from 'react';
import { useWallet } from '../context/WalletContext';
import {
  Shield,
  Database,
  History,
  Activity,
  Info,
  Search,
  Copy,
  Check,
  ToggleLeft,
  ToggleRight,
  Lock,
  Building,
  FileCheck2,
  AlertTriangle,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { citizen, registries, logs, activeStreams, toggleRegistry, revokeStream, chainVerified } =
    useWallet();
  const [searchQuery, setSearchQuery] = useState('');
  const [logFilter, setLogFilter] = useState<string>('ALL');
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);

  const handleCopyHash = (hash: string, logId: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedLogId(logId);
    setTimeout(() => setCopiedLogId(null), 1500);
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch =
      log.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.hash.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = logFilter === 'ALL' || log.action === logFilter;
    return matchesSearch && matchesFilter;
  });

  const filterOptions = [
    'ALL',
    'AUTHENTICATED',
    'REQUEST_RECEIVED',
    'CONSENT_GRANTED',
    'CONSENT_DENIED',
    'DATA_STREAMED',
    'SESSION_TIMEOUT',
  ];

  const getActionStyle = (action: string) => {
    switch (action) {
      case 'AUTHENTICATED':
        return 'bg-indigo-50 text-indigo-600 border-indigo-200/60';
      case 'REQUEST_RECEIVED':
        return 'bg-amber-50 text-amber-600 border-amber-200/60';
      case 'CONSENT_GRANTED':
        return 'bg-emerald-50 text-emerald-600 border-emerald-200/60';
      case 'CONSENT_DENIED':
        return 'bg-red-50 text-red-500 border-red-200/60';
      case 'DATA_STREAMED':
        return 'bg-cyan-50 text-cyan-600 border-cyan-200/60';
      case 'SESSION_TIMEOUT':
        return 'bg-neutral-100 text-neutral-500 border-neutral-200/60';
      default:
        return 'bg-neutral-100 text-neutral-500 border-neutral-200/60';
    }
  };

  return (
    <div className="space-y-5">
      {/* ── PROFILE OVERVIEW ── */}
      <div className="bg-white rounded-[20px] border border-neutral-200/60 p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)] relative overflow-hidden">
        <div className="absolute top-4 right-4 opacity-[0.04] pointer-events-none">
          <Shield className="w-40 h-40 text-[#1D1D1F]" />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1D1D1F] tracking-tight flex items-center gap-2 flex-wrap">
              Identity Vault
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F5F5F7] text-[#86868B] border border-neutral-200/60 font-mono">
                ACTIVE
              </span>
            </h2>
            <p className="text-[#86868B] text-[13px] mt-1">
              Decentralized Ephemeral Identity & Data Stream Router
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 bg-[#F5F5F7] p-3.5 rounded-2xl border border-neutral-200/60 min-w-0 sm:min-w-[260px]">
            <div>
              <span className="text-[10px] text-[#86868B] font-mono block uppercase">Profile</span>
              <span className="text-[13px] font-semibold text-[#1D1D1F] mt-0.5 block truncate">
                {citizen.fullName}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#86868B] font-mono block uppercase">
                National ID
              </span>
              <span className="text-[13px] font-semibold text-indigo-600 mt-0.5 block font-mono truncate">
                {citizen.nationalIdMasked}
              </span>
            </div>
          </div>
        </div>

        {/* Info banner */}
        <div className="mt-4 p-3.5 bg-indigo-50/50 rounded-2xl border border-indigo-100/50 flex items-start gap-2.5 relative z-10">
          <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
          <p className="text-[12px] text-[#6E6E73] leading-[1.55]">
            <strong className="text-[#1D1D1F]">Zero-Storage Architecture:</strong> VeriGate acts as
            a secure, ephemeral gateway. We do not store your records. Data is streamed in-memory
            directly from authoritative registers and flushes on session timeout.
          </p>
        </div>
      </div>

      {/* ── ACTIVE STREAMS ── */}
      {activeStreams.length > 0 && (
        <div className="bg-white rounded-[20px] border border-emerald-200/40 p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)] relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-bold text-[#1D1D1F] flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
              Active Streams ({activeStreams.length})
            </h3>
            <span className="text-[10px] px-2.5 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-200/60 rounded-full font-mono font-medium">
              TLS TUNNEL ACTIVE
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {activeStreams.map((stream) => (
              <div
                key={stream.requestId}
                className="bg-[#F5F5F7] border border-neutral-200/60 rounded-2xl p-4 space-y-3 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-400 via-teal-400 to-indigo-400" />

                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] text-[#86868B] font-mono block uppercase">
                      Recipient
                    </span>
                    <h4 className="text-[13px] font-bold text-[#1D1D1F] mt-0.5 flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-[#86868B]" />
                      {stream.vendorName}
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[#86868B] font-mono block uppercase">
                      Expires
                    </span>
                    <span className="text-[12px] font-mono font-semibold text-emerald-600 block mt-0.5">
                      {new Date(stream.expiresAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] text-[#86868B] font-mono block uppercase">
                    Scopes
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {stream.fields.map(fieldId => (
                      <span
                        key={fieldId}
                        className="text-[10px] px-2 py-0.5 bg-white border border-neutral-200/60 text-[#6E6E73] rounded-md font-mono"
                      >
                        {fieldId}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-neutral-200/40 flex items-center justify-between text-[10px] text-[#86868B]">
                  <span className="flex items-center gap-1">
                    <Lock className="w-3 h-3 text-emerald-500" />
                    Encrypted stream
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[9px] uppercase">
                      REQ: {stream.requestId.substring(0, 8)}…
                    </span>
                    <button
                      type="button"
                      onClick={() => void revokeStream(stream.streamToken || stream.requestId)}
                      className="text-[10px] font-semibold text-red-500 hover:text-red-600 px-2 py-0.5 rounded-md bg-red-50 border border-red-200/60 transition-colors"
                    >
                      Revoke
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── REGISTRIES + LEDGER GRID ── */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* ── LEFT: Linked Registries ── */}
        <div className="lg:col-span-1 space-y-5">
          <div className="bg-white rounded-[20px] border border-neutral-200/60 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14px] font-bold text-[#1D1D1F] flex items-center gap-2">
                <Database className="w-4 h-4 text-[#86868B]" />
                Linked Repositories
              </h3>
              <span className="text-[10px] text-[#86868B]">POPIA</span>
            </div>

            <p className="text-[11px] text-[#86868B] leading-normal mb-4">
              Toggle off to immediately block registry query routers.
            </p>

            <div className="space-y-2.5">
              {registries.map(registry => (
                <div
                  key={registry.id}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    registry.status === 'CONNECTED'
                      ? 'bg-[#F5F5F7] border-neutral-200/60 hover:border-neutral-300'
                      : 'bg-neutral-50 border-neutral-100 opacity-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <h4 className="text-[13px] font-semibold text-[#1D1D1F] truncate">
                        {registry.name}
                      </h4>
                      <span className="text-[10px] text-[#86868B] mt-0.5 block font-mono">
                        Synced: {registry.lastSync}
                      </span>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={registry.status === 'CONNECTED'}
                      aria-label={`Toggle ${registry.name}`}
                      onClick={() => toggleRegistry(registry.id)}
                      className="text-[#86868B] hover:text-[#1D1D1F] transition-colors p-0.5 shrink-0"
                    >
                      {registry.status === 'CONNECTED' ? (
                        <ToggleRight className="w-9 h-9 text-indigo-500" />
                      ) : (
                        <ToggleLeft className="w-9 h-9 text-neutral-300" />
                      )}
                    </button>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-neutral-200/40 text-[9px]">
                    <span className="font-mono text-[#86868B] uppercase">{registry.category}</span>
                    <span
                      className={`font-semibold ${
                        registry.status === 'CONNECTED' ? 'text-emerald-500' : 'text-neutral-400'
                      }`}
                    >
                      {registry.status === 'CONNECTED' ? 'Linked & Verified' : 'Access Blocked'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT: Immutable Ledger ── */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-[20px] border border-neutral-200/60 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] flex flex-col min-h-[480px]">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
              <div>
                <h3 className="text-[14px] font-bold text-[#1D1D1F] flex items-center gap-2">
                  <History className="w-4 h-4 text-[#86868B]" />
                  Security Ledger
                </h3>
                <p className="text-[11px] text-[#86868B] mt-0.5">
                  Cryptographically chained audit trail
                </p>
              </div>

              <select
                aria-label="Filter security audit events"
                value={logFilter}
                onChange={e => setLogFilter(e.target.value)}
                className="bg-[#F5F5F7] text-[12px] text-[#1D1D1F] font-medium px-3 py-1.5 rounded-xl border border-neutral-200/60 outline-none cursor-pointer"
              >
                {filterOptions.map(option => (
                  <option key={option} value={option}>
                    {option === 'ALL' ? 'All Events' : option.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            {/* Search */}
            <div className="my-3 flex items-center gap-2.5 bg-[#F5F5F7] border border-neutral-200/60 rounded-2xl px-3.5 py-2.5">
              <Search className="w-4 h-4 text-[#C7C7CC] shrink-0" />
              <input
                type="text"
                aria-label="Search audit trail"
                placeholder="Search audit trail by description or hash…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="bg-transparent text-[13px] text-[#1D1D1F] placeholder-[#C7C7CC] w-full outline-none"
              />
            </div>

            {/* Log list */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[380px] custom-scrollbar">
              {filteredLogs.length > 0 ? (
                filteredLogs.map(log => (
                  <div
                    key={log.id}
                    className="p-3 bg-[#FAFAFA] rounded-2xl border border-neutral-100 hover:border-neutral-200 transition-all space-y-1.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-[9px] font-mono font-semibold border ${getActionStyle(
                            log.action
                          )}`}
                        >
                          {log.action.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] text-[#C7C7CC] font-mono">
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        aria-label={`Copy audit hash ${log.hash}`}
                        onClick={() => handleCopyHash(log.hash, log.id)}
                        className="flex items-center gap-1.5 text-[9px] font-mono text-[#86868B] hover:text-[#1D1D1F] bg-white hover:bg-[#F5F5F7] py-0.5 px-2 rounded-lg border border-neutral-200/60 transition-all self-start sm:self-auto"
                      >
                        {copiedLogId === log.id ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-emerald-500" />
                            <span className="text-emerald-500">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-2.5 h-2.5" />
                            <span>{log.hash.substring(0, 10)}…</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-[12px] text-[#6E6E73] leading-relaxed">{log.details}</p>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center space-y-2">
                  <AlertTriangle className="w-8 h-8 text-neutral-200" />
                  <p className="text-[13px] font-semibold text-[#86868B]">No logs found</p>
                  <p className="text-[11px] text-[#C7C7CC]">Try adjusting your filters or search.</p>
                </div>
              )}
            </div>

            {/* Ledger footer */}
            <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between text-[9px] font-mono uppercase">
              <span
                className={`flex items-center gap-1 ${
                  chainVerified ? 'text-emerald-600' : 'text-red-500'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                {chainVerified ? 'Ledger chain verified' : 'Ledger chain integrity warning'}
              </span>
              <span className="text-[#C7C7CC]">SHA-256</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
