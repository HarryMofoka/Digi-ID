'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Fingerprint,
  Check,
  X,
  Building2,
  Heart,
  Landmark,
  Sparkles,
  ShieldAlert,
  Clock,
} from 'lucide-react';

/* ─────────────────────────────────────────────
   State machine for biometric scanner
───────────────────────────────────────────── */
type ScanState = 'idle' | 'scanning' | 'approved' | 'denied';

/* ─────────────────────────────────────────────
   Fake ledger data
───────────────────────────────────────────── */
const ledgerEntries = [
  { action: 'CONSENT GRANTED', target: 'Apex Health Group', time: '2 min ago', color: 'text-emerald-500', bg: 'bg-emerald-50' },
  { action: 'REQUEST DENIED', target: 'Unknown Vendor', time: '18 min ago', color: 'text-red-400', bg: 'bg-red-50' },
  { action: 'STREAM CLOSED', target: 'Capital Trust Bank', time: '1 hr ago', color: 'text-neutral-400', bg: 'bg-neutral-100' },
  { action: 'AUTHENTICATED', target: 'FaceID Step-Up', time: '1 hr ago', color: 'text-indigo-500', bg: 'bg-indigo-50' },
  { action: 'CONSENT GRANTED', target: 'PrimeHire Recruiters', time: '3 hr ago', color: 'text-emerald-500', bg: 'bg-emerald-50' },
];

/* ─────────────────────────────────────────────
   Connected systems sidebar data
───────────────────────────────────────────── */
const connectedSystems = [
  { name: 'Home Affairs', icon: Building2, status: 'Online', synced: 'Just now' },
  { name: 'National Health', icon: Heart, status: 'Online', synced: '4 min ago' },
  { name: 'Central Bank', icon: Landmark, status: 'Online', synced: '12 min ago' },
];

/* ─────────────────────────────────────────────
   AI analysis items
───────────────────────────────────────────── */
const aiInsights = [
  { flag: 'excessive', text: 'Credit history not required for identity verification.' },
  { flag: 'minimized', text: 'Salary records auto-masked to boolean confirmation only.' },
  { flag: 'safe', text: 'Name and citizen status verified as essential fields.' },
];

/* ─────────────────────────────────────────────
   SPRING CONFIG (consistent Apple-like physics)
───────────────────────────────────────────── */
const spring = { type: 'spring' as const, stiffness: 100, damping: 20 };

export const InteractiveDashboardCanvas: React.FC = () => {
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [scanProgress, setScanProgress] = useState(0);

  /* Biometric scan simulator */
  useEffect(() => {
    if (scanState !== 'scanning') return;
    setScanProgress(0);
    const interval = setInterval(() => {
      setScanProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          setScanState('approved');
          return 100;
        }
        return p + 5;
      });
    }, 75);
    return () => clearInterval(interval);
  }, [scanState]);

  /* Auto-reset after approved or denied */
  useEffect(() => {
    if (scanState !== 'approved' && scanState !== 'denied') return;
    const t = setTimeout(() => setScanState('idle'), 3500);
    return () => clearTimeout(t);
  }, [scanState]);

  const handleApprove = () => {
    if (scanState === 'idle') setScanState('scanning');
  };

  const handleDeny = () => {
    if (scanState === 'idle') setScanState('denied');
  };

  return (
    <section className="relative px-4 sm:px-6 pb-16 sm:pb-24">
      <div className="max-w-6xl mx-auto">
        {/* Canvas frame — subtle card with hairline border */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...spring, delay: 0.3 }}
          className="relative rounded-[28px] bg-[#F5F5F7] border border-neutral-200/60 p-3 sm:p-4 shadow-[0_12px_60px_-15px_rgba(0,0,0,0.08)]"
        >
          {/* Inner dashboard surface */}
          <div className="rounded-[20px] bg-white border border-neutral-100 overflow-hidden">
            {/* Dashboard top bar */}
            <div className="h-11 border-b border-neutral-100 flex items-center px-5 gap-3">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-[#FF5F57]" />
                <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                <div className="w-3 h-3 rounded-full bg-[#28C840]" />
              </div>
              <div className="flex-1 flex justify-center">
                <div className="h-6 w-56 rounded-lg bg-[#F5F5F7] border border-neutral-200/60 flex items-center justify-center">
                  <span className="text-[10px] text-[#86868B] font-medium tracking-wide">
                    verigate.io/wallet/dashboard
                  </span>
                </div>
              </div>
              <div className="w-12" />
            </div>

            {/* Bento grid layout */}
            <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr_280px] min-h-[520px]">
              {/* ─── LEFT PANEL: Connected Systems ─── */}
              <div className="hidden lg:flex flex-col border-r border-neutral-100 p-5 gap-5">
                <div>
                  <h3 className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider mb-3">
                    Connected Systems
                  </h3>
                  <div className="space-y-2.5">
                    {connectedSystems.map((sys) => (
                      <div
                        key={sys.name}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAFAFA] border border-neutral-100 hover:border-neutral-200/80 transition-colors duration-200"
                      >
                        <div className="w-8 h-8 rounded-lg bg-white border border-neutral-100 flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                          <sys.icon className="w-4 h-4 text-[#1D1D1F]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-[12px] font-semibold text-[#1D1D1F] block truncate">
                            {sys.name}
                          </span>
                          <span className="text-[10px] text-[#86868B]">
                            {sys.synced}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          <span className="text-[10px] font-medium text-emerald-500">
                            {sys.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Shield status */}
                <div className="mt-auto p-3.5 rounded-xl bg-gradient-to-br from-indigo-50/80 to-purple-50/60 border border-indigo-100/50">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Shield className="w-4 h-4 text-indigo-500" />
                    <span className="text-[12px] font-semibold text-[#1D1D1F]">
                      Shield Active
                    </span>
                  </div>
                  <p className="text-[11px] text-[#86868B] leading-[1.4]">
                    AI Guardian monitoring all inbound data access requests in real-time.
                  </p>
                </div>
              </div>

              {/* ─── CENTER PANEL: Floating Request Modal ─── */}
              <div className="relative flex items-center justify-center p-6 sm:p-8 bg-gradient-to-b from-white to-[#FAFAFA]">
                {/* Subtle grid pattern behind */}
                <div
                  className="absolute inset-0 opacity-[0.35]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, #d4d4d8 1px, transparent 1px)',
                    backgroundSize: '24px 24px',
                  }}
                />

                {/* The Floating Request Card with AI Glow Border */}
                <motion.div
                  layout
                  transition={spring}
                  className="relative z-10 w-full max-w-sm"
                >
                  {/* AI glow ring — the iridescent pulsing border */}
                  <div className="absolute -inset-[3px] rounded-[24px] bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 opacity-60 blur-sm animate-ai-pulse pointer-events-none" />
                  <div className="absolute -inset-[1.5px] rounded-[23px] bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 opacity-80 pointer-events-none animate-ai-pulse" />

                  {/* Card surface */}
                  <div className="relative bg-white rounded-[22px] border border-neutral-100 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.08)] overflow-hidden">
                    {/* Card header */}
                    <div className="p-5 pb-4 border-b border-neutral-100">
                      <div className="flex items-center justify-between mb-3">
                        <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-amber-50 border border-amber-200/60 text-[11px] font-semibold text-amber-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                          Incoming Request
                        </span>
                        <span className="text-[10px] text-[#86868B] font-mono">
                          REQ-4821
                        </span>
                      </div>
                      <h4 className="text-[16px] font-bold text-[#1D1D1F] mb-0.5">
                        Global Corp Inc.
                      </h4>
                      <p className="text-[12px] text-[#86868B]">
                        Employment credential audit for Senior Developer role
                      </p>
                    </div>

                    {/* AI Guardian Analysis */}
                    <div className="mx-5 mt-4 mb-3 p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/30 border border-indigo-100/40">
                      <div className="flex items-center gap-2 mb-2.5">
                        <Sparkles className="w-4 h-4 text-indigo-500" />
                        <span className="text-[12px] font-bold text-[#1D1D1F]">
                          AI Guardian Audit
                        </span>
                      </div>
                      <div className="space-y-2">
                        {aiInsights.map((insight, i) => (
                          <div key={i} className="flex items-start gap-2">
                            <div className="mt-0.5">
                              {insight.flag === 'excessive' ? (
                                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                              ) : insight.flag === 'minimized' ? (
                                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                              ) : (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              )}
                            </div>
                            <span className="text-[11px] text-[#6E6E73] leading-[1.45]">
                              {insight.text}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-indigo-100/40 text-[11px] font-semibold text-indigo-600">
                        Automatically minimized to essential records only.
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="p-5 pt-3 flex gap-2.5">
                      {scanState === 'denied' ? (
                        <motion.div
                          key="deny-feedback"
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex-1 h-10 rounded-xl bg-red-500 flex items-center justify-center gap-2 text-white text-[13px] font-semibold"
                        >
                          <X className="w-4 h-4" />
                          <span>Request Denied — Transit Blocked</span>
                        </motion.div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={handleDeny}
                            disabled={scanState !== 'idle'}
                            className="flex-1 h-10 rounded-xl border border-neutral-200 text-[13px] font-semibold text-[#86868B] hover:text-[#1D1D1F] hover:border-neutral-300 disabled:opacity-40 active:scale-[0.97] transition-all duration-200"
                          >
                            Deny
                          </button>

                          {/* Biometric approve button with state machine */}
                          <AnimatePresence mode="wait">
                            {scanState === 'idle' && (
                              <motion.button
                                key="approve-idle"
                                type="button"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ duration: 0.2 }}
                                onClick={handleApprove}
                                className="flex-1 h-10 rounded-xl bg-[#1D1D1F] text-white text-[13px] font-semibold flex items-center justify-center gap-2 hover:bg-[#333336] active:scale-[0.97] transition-all duration-200 shadow-sm"
                              >
                                <Fingerprint className="w-4 h-4" />
                                Approve via Biometrics
                              </motion.button>
                            )}

                            {scanState === 'scanning' && (
                              <motion.div
                                key="approve-scanning"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={spring}
                                className="flex-1 h-10 rounded-xl bg-[#1D1D1F] flex items-center justify-center gap-3 overflow-hidden relative"
                              >
                                {/* Scanning progress bar */}
                                <div
                                  className="absolute inset-0 bg-indigo-600/30 transition-all duration-100 ease-linear"
                                  style={{ width: `${scanProgress}%` }}
                                />
                                <div className="relative flex items-center gap-2">
                                  <Fingerprint className="w-4 h-4 text-indigo-300 animate-pulse" />
                                  <span className="text-[12px] text-white/80 font-medium">
                                    Scanning…
                                  </span>
                                </div>
                              </motion.div>
                            )}

                            {scanState === 'approved' && (
                              <motion.div
                                key="approve-success"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={spring}
                                className="flex-1 h-10 rounded-xl bg-emerald-500 flex items-center justify-center gap-2"
                              >
                                <Check className="w-4 h-4 text-white" />
                                <span className="text-[13px] text-white font-semibold">
                                  Authorized
                                </span>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* ─── RIGHT PANEL: Activity Ledger ─── */}
              <div className="hidden lg:flex flex-col border-l border-neutral-100 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
                    Activity Ledger
                  </h3>
                  <Clock className="w-3.5 h-3.5 text-[#C7C7CC]" />
                </div>

                <div className="space-y-2 flex-1 overflow-hidden">
                  {ledgerEntries.map((entry, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + i * 0.08, duration: 0.4 }}
                      className="p-3 rounded-xl bg-[#FAFAFA] border border-neutral-100 hover:border-neutral-200/80 transition-colors duration-200 group cursor-default"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${entry.color}`}
                        >
                          {entry.action}
                        </span>
                        <span className="text-[10px] text-[#C7C7CC]">
                          {entry.time}
                        </span>
                      </div>
                      <span className="text-[12px] font-medium text-[#1D1D1F]">
                        {entry.target}
                      </span>
                    </motion.div>
                  ))}
                </div>

                {/* Hash verification bar */}
                <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between">
                  <span className="text-[10px] text-[#C7C7CC] font-mono">
                    0xA4F8…39BE
                  </span>
                  <span className="text-[10px] text-[#86868B] font-medium">
                    Chain verified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
