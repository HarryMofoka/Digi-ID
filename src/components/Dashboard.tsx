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
  ExternalLink,
  Lock,
  RefreshCw,
  Building,
  KeyRound,
  FileCheck2,
  Calendar,
  AlertTriangle
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { citizen, registries, logs, activeStreams, toggleRegistry } = useWallet();
  const [searchQuery, setSearchQuery] = useState('');
  const [logFilter, setLogFilter] = useState<string>('ALL');
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);

  const handleCopyHash = (hash: string, logId: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedLogId(logId);
    setTimeout(() => setCopiedLogId(null), 1500);
  };

  const filteredLogs = logs
    .filter(log => {
      const matchesSearch = log.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            log.hash.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesFilter = logFilter === 'ALL' || log.action === logFilter;
      return matchesSearch && matchesFilter;
    });

  // Unique actions for filters
  const filterOptions = ['ALL', 'AUTHENTICATED', 'REQUEST_RECEIVED', 'CONSENT_GRANTED', 'CONSENT_DENIED', 'DATA_STREAMED', 'SESSION_TIMEOUT'];

  return (
    <div className="space-y-6">
      
      {/* WALLET PROFILE OVERVIEW */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5 shrink-0 pointer-events-none">
          <Shield className="w-48 h-48 text-indigo-400" />
        </div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              VeriGate Identity Vault
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-400 border border-indigo-900 font-mono tracking-normal font-medium">
                V1.0.2 ACTIVE
              </span>
            </h2>
            <p className="text-zinc-400 text-sm mt-1">
              Decentralized Ephemeral Identity & Data Stream Router
            </p>
          </div>
          
          {/* Key metadata */}
          <div className="grid grid-cols-2 gap-4 bg-zinc-950/60 p-4 rounded-xl border border-zinc-800/80 min-w-[280px]">
            <div>
              <span className="text-[10px] text-zinc-500 font-mono block uppercase">Citizen Profile</span>
              <span className="text-sm font-semibold text-white mt-0.5 block">{citizen.fullName}</span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 font-mono block uppercase">National ID</span>
              <span className="text-sm font-semibold text-indigo-400 mt-0.5 block font-mono">{citizen.nationalIdMasked}</span>
            </div>
          </div>
        </div>

        {/* POPIA / GDPR Warning Banner */}
        <div className="mt-5 p-3.5 bg-indigo-950/20 rounded-xl border border-indigo-900/40 flex items-start gap-3">
          <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
          <div className="text-xs text-indigo-300/90 leading-relaxed">
            <strong className="text-white">Zero-Storage Architecture:</strong> VeriGate acts as a secure, ephemeral gateway. We do not store your actual health, financial, or credential records. Approved vendors stream records in-memory directly from authoritative government/banking registers. The data lease expires and flushes completely when active sessions time out.
          </div>
        </div>
      </div>

      {/* ACTIVE EPHEMERAL DATA STREAMS */}
      {activeStreams.length > 0 && (
        <div className="bg-zinc-900 border border-indigo-500/20 rounded-2xl p-6 shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
              Active Ephemeral Data Streams ({activeStreams.length})
            </h3>
            <span className="inline-flex text-[10px] px-2 py-0.5 bg-emerald-950/80 text-emerald-400 border border-emerald-900 rounded font-mono">
              SECURE TLS TUNNEL ACTIVE
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {activeStreams.map((stream, idx) => (
              <div 
                key={idx} 
                className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between space-y-3 relative overflow-hidden"
              >
                {/* Visual indicator of streaming */}
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500 animate-pulse"></div>
                
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] text-zinc-500 font-mono block uppercase">Data Recipient</span>
                    <h4 className="text-sm font-bold text-white mt-0.5 flex items-center gap-1.5">
                      <Building className="w-4 h-4 text-zinc-400" />
                      {stream.vendorName}
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-zinc-500 font-mono block uppercase">Stream Lease Expiry</span>
                    <span className="text-xs font-mono font-bold text-emerald-400 block mt-0.5">
                      {new Date(stream.expiresAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] text-zinc-500 font-mono block uppercase">Streaming Scopes</span>
                  <div className="flex flex-wrap gap-1">
                    {stream.fields.map(fieldId => (
                      <span key={fieldId} className="text-[10px] px-2 py-0.5 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded font-mono">
                        {fieldId}
                      </span>
                    ))}
                  </div>
                </div>
                
                <div className="pt-2 border-t border-zinc-900 flex items-center justify-between text-[10px] text-zinc-500">
                  <span className="flex items-center gap-1">
                    <Lock className="w-3 h-3 text-emerald-500" />
                    Encrypted on-demand stream
                  </span>
                  <span className="font-mono text-[9px] uppercase">
                    REQ ID: {stream.requestId.substring(0, 8)}...
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        
        {/* LINKED REGISTRY SOURCES (Left Column on Desktop) */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Database className="w-5 h-5 text-zinc-400" />
                Linked Repositories
              </h3>
              <span className="text-[10px] text-zinc-500">
                POPIA Compliant
              </span>
            </div>
            
            <p className="text-xs text-zinc-400 leading-normal mb-4">
              Disable links to immediately block registry query routers.
            </p>

            <div className="space-y-3">
              {registries.map(registry => (
                <div 
                  key={registry.id} 
                  className={`p-3.5 rounded-xl border transition-all ${
                    registry.status === 'CONNECTED' 
                      ? 'bg-zinc-950 border-zinc-800 hover:border-zinc-700' 
                      : 'bg-zinc-950/40 border-zinc-900/60 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white">
                        {registry.name}
                      </h4>
                      <span className="text-[9px] text-zinc-500 mt-1 block font-mono">
                        Last sync: {registry.lastSync}
                      </span>
                    </div>
                    
                    <button
                      onClick={() => toggleRegistry(registry.id)}
                      className="text-zinc-400 hover:text-white transition-colors p-1"
                    >
                      {registry.status === 'CONNECTED' ? (
                        <ToggleRight className="w-10 h-10 text-indigo-500" />
                      ) : (
                        <ToggleLeft className="w-10 h-10 text-zinc-600" />
                      )}
                    </button>
                  </div>
                  
                  <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-zinc-900 text-[9px]">
                    <span className="font-mono text-zinc-500 uppercase">{registry.category}</span>
                    <span className={`font-semibold ${
                      registry.status === 'CONNECTED' ? 'text-emerald-400' : 'text-zinc-500'
                    }`}>
                      {registry.status === 'CONNECTED' ? 'Linked & Verified' : 'Access Blocked'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* IMMUTABLE TRANSACTION LEDGER HISTORY (Right Columns on Desktop) */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col min-h-[500px]">
            
            {/* Ledger Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <History className="w-5 h-5 text-zinc-400" />
                  Immutable Security Ledger
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Cryptographically chained log of actions & data streams.
                </p>
              </div>

              {/* Action filters */}
              <div className="flex items-center gap-2 bg-zinc-950/60 p-1 rounded-lg border border-zinc-800">
                <select
                  value={logFilter}
                  onChange={(e) => setLogFilter(e.target.value)}
                  className="bg-transparent text-xs text-zinc-300 font-medium px-2 py-1 outline-none cursor-pointer"
                >
                  {filterOptions.map(option => (
                    <option key={option} value={option} className="bg-zinc-950 text-zinc-300 text-xs">
                      {option === 'ALL' ? 'All Events' : option.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Ledger Search & Stats */}
            <div className="my-4 flex items-center gap-3 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2">
              <Search className="w-4 h-4 text-zinc-500 shrink-0" />
              <input
                type="text"
                placeholder="Search audit trail by detail description or hash..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-xs text-white placeholder-zinc-500 w-full outline-none"
              />
            </div>

            {/* Ledger Timeline List */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[400px] custom-scrollbar">
              {filteredLogs.length > 0 ? (
                filteredLogs.map(log => {
                  // Badge styling based on action
                  const getActionStyle = (action: string) => {
                    switch(action) {
                      case 'AUTHENTICATED':
                        return 'bg-indigo-950/80 text-indigo-400 border-indigo-900/50';
                      case 'REQUEST_RECEIVED':
                        return 'bg-amber-950/80 text-amber-400 border-amber-900/50';
                      case 'CONSENT_GRANTED':
                        return 'bg-emerald-950/80 text-emerald-400 border-emerald-900/50';
                      case 'CONSENT_DENIED':
                        return 'bg-red-950/80 text-red-400 border-red-900/50';
                      case 'DATA_STREAMED':
                        return 'bg-cyan-950/80 text-cyan-400 border-cyan-900/50';
                      case 'SESSION_TIMEOUT':
                        return 'bg-zinc-950/80 text-zinc-400 border-zinc-800/80';
                      default:
                        return 'bg-zinc-950 text-zinc-400 border-zinc-800';
                    }
                  };

                  return (
                    <div 
                      key={log.id} 
                      className="p-3 bg-zinc-950/60 rounded-xl border border-zinc-800/60 hover:bg-zinc-950 hover:border-zinc-800 transition-all flex flex-col space-y-2"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[9px] font-mono font-semibold border ${getActionStyle(log.action)}`}>
                            {log.action.replace('_', ' ')}
                          </span>
                          <span className="text-[10px] text-zinc-500 font-mono">
                            {new Date(log.timestamp).toLocaleString()}
                          </span>
                        </div>
                        
                        {/* Copyable cryptographic block hash */}
                        <button
                          onClick={() => handleCopyHash(log.hash, log.id)}
                          className="flex items-center gap-1.5 text-[9px] font-mono text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 py-0.5 px-2 rounded border border-zinc-800 transition-all self-start sm:self-auto"
                        >
                          {copiedLogId === log.id ? (
                            <>
                              <Check className="w-2.5 h-2.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-2.5 h-2.5" />
                              <span>{log.hash.substring(0, 10)}...</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-xs text-zinc-300 font-sans leading-relaxed">
                        {log.details}
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center text-zinc-500 space-y-2">
                  <AlertTriangle className="w-8 h-8 text-zinc-600" />
                  <p className="text-xs font-semibold">No ledger logs found</p>
                  <p className="text-[10px] text-zinc-600">Try adjusting your filters or search terms.</p>
                </div>
              )}
            </div>
            
            {/* Ledger footer showing immutable statement */}
            <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between text-[9px] text-zinc-500 font-mono uppercase">
              <span className="flex items-center gap-1">
                <FileCheck2 className="w-3.5 h-3.5" /> Immutable ledger chain verified
              </span>
              <span>SHA-256 HASH VERIFICATION</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
