'use client';

import React, { useState } from 'react';
import { WalletProvider, useWallet } from '../../context/WalletContext';
import { useAuthSession } from '../../hooks/useAuthSession';
import { Dashboard } from '../../components/Dashboard';
import { ConsentNotification } from '../../components/ConsentNotification';
import { VendorPortal } from '../../components/VendorPortal';
import {
  Shield,
  Building2,
  Timer,
  LogOut,
  AlertTriangle,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';

/* ─────────────────────────────────────────────
   Inner App (needs WalletProvider context)
───────────────────────────────────────────── */
function AppInner() {
  const { requests } = useWallet();
  const pendingCount = requests.filter(r => r.status === 'PENDING').length;

  const [activeView, setActiveView] = useState<'citizen' | 'vendor'>('citizen');

  const { isAuthenticated, timeLeft, logout, login } = useAuthSession({
    timeoutMs: 120_000,
  });

  const sessionPercent = Math.round((timeLeft / 120_000) * 100);
  const timeLeftSec = Math.ceil(timeLeft / 1000);
  const isWarning = timeLeftSec <= 30;

  /* ── Logged-out screen ── */
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] p-6">
        <div className="max-w-sm w-full text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-[20px] bg-white border border-neutral-200/60 shadow-md mx-auto">
            <Shield className="w-8 h-8 text-[#1D1D1F]" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#1D1D1F]">Session Expired</h1>
            <p className="text-sm text-[#86868B] leading-relaxed">
              Your VeriGate session has timed out after 2 minutes of inactivity.
              All ephemeral data streams have been securely flushed.
            </p>
          </div>

          <div className="p-4 bg-amber-50 border border-amber-200/60 rounded-2xl text-xs text-amber-700 leading-relaxed text-left flex gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <span>
              <strong className="text-amber-800">Security Notice:</strong> No identity records were stored
              locally during this session. All transit data was held exclusively
              in memory per POPIA compliance requirements.
            </span>
          </div>

          <button
            onClick={login}
            className="w-full py-3 rounded-2xl bg-[#1D1D1F] hover:bg-[#333336] text-sm font-semibold text-white transition-colors shadow-md active:scale-[0.98]"
          >
            Re-authenticate to VeriGate
          </button>
        </div>
      </div>
    );
  }

  /* ── Main authenticated app ── */
  return (
    <div className="min-h-screen bg-[#F5F5F7] flex flex-col">

      {/* ── SESSION COUNTDOWN BAR ── */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <div
          className="h-[3px] transition-all duration-300 ease-linear"
          style={{
            width: `${sessionPercent}%`,
            background: isWarning
              ? 'linear-gradient(90deg, #ef4444, #f97316)'
              : 'linear-gradient(90deg, #818cf8, #a78bfa, #c084fc)',
          }}
        />
      </div>

      {/* ── TOP NAVIGATION ── */}
      <header className="sticky top-0 z-40 bg-white/70 backdrop-blur-xl border-b border-neutral-200/60 shadow-[0_1px_3px_rgba(0,0,0,0.04)] px-4 sm:px-6">
        <div className="max-w-7xl mx-auto h-14 flex items-center justify-between gap-4">

          {/* Brand + Back */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/"
              className="flex items-center gap-1.5 text-[13px] font-medium text-[#86868B] hover:text-[#1D1D1F] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </a>
            <div className="w-px h-5 bg-neutral-200" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#1D1D1F] flex items-center justify-center shadow-sm">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <span className="text-[15px] font-semibold text-[#1D1D1F] tracking-tight hidden sm:block">
                VeriGate
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F5F5F7] border border-neutral-200/60 text-[#86868B] font-mono hidden md:inline-flex">
                v1.0
              </span>
            </div>
          </div>

          {/* View Toggle Tabs */}
          <div className="flex items-center bg-[#F5F5F7] border border-neutral-200/60 rounded-xl p-1 gap-1">
            <button
              onClick={() => setActiveView('citizen')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all ${
                activeView === 'citizen'
                  ? 'bg-white text-[#1D1D1F] shadow-sm border border-neutral-200/60'
                  : 'text-[#86868B] hover:text-[#1D1D1F]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Citizen Wallet</span>
              {pendingCount > 0 && (
                <span className="ml-0.5 flex items-center justify-center w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold">
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveView('vendor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all ${
                activeView === 'vendor'
                  ? 'bg-white text-[#1D1D1F] shadow-sm border border-neutral-200/60'
                  : 'text-[#86868B] hover:text-[#1D1D1F]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Vendor Portal</span>
            </button>
          </div>

          {/* Right-side controls */}
          <div className="flex items-center gap-2.5">
            <div
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-mono transition-all ${
                isWarning
                  ? 'bg-red-50 border border-red-200/60 text-red-500 animate-pulse-fast'
                  : 'bg-[#F5F5F7] border border-neutral-200/60 text-[#86868B]'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              {Math.floor(timeLeftSec / 60)}:{String(timeLeftSec % 60).padStart(2, '0')}
            </div>

            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200/60 bg-white text-[#86868B] hover:text-[#1D1D1F] hover:border-neutral-300 text-[12px] font-medium transition-all shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── SPLIT DESKTOP LAYOUT ── */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Desktop: two-panel */}
        <div className="hidden lg:grid lg:grid-cols-2 gap-6">
          <section className="space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 text-indigo-500" />
              <h2 className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
                Citizen Identity Wallet
              </h2>
              {pendingCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-500 border border-red-200/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                  {pendingCount} pending
                </span>
              )}
            </div>
            <Dashboard />
          </section>

          <section className="space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="w-4 h-4 text-[#86868B]" />
              <h2 className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
                Vendor Request Portal
              </h2>
            </div>
            <VendorPortal />
          </section>
        </div>

        {/* Mobile: tab-driven */}
        <div className="lg:hidden">
          {activeView === 'citizen' ? (
            <div className="animate-fadeIn">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-4 h-4 text-indigo-500" />
                <h2 className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
                  Citizen Identity Wallet
                </h2>
              </div>
              <Dashboard />
            </div>
          ) : (
            <div className="animate-fadeIn">
              <div className="flex items-center gap-2 mb-4">
                <Building2 className="w-4 h-4 text-[#86868B]" />
                <h2 className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
                  Vendor Request Portal
                </h2>
              </div>
              <VendorPortal />
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200/60 bg-white px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] text-[#C7C7CC] font-mono">
          <span>VeriGate v1.0.2 — Zero-Trust Architecture</span>
          <span className="flex items-center gap-3">
            <span>POPIA</span>
            <span className="text-neutral-200">·</span>
            <span>GDPR</span>
            <span className="text-neutral-200">·</span>
            <span>No Persistent PII</span>
          </span>
        </div>
      </footer>

      <ConsentNotification />
    </div>
  );
}

export default function WalletPage() {
  return (
    <WalletProvider>
      <AppInner />
    </WalletProvider>
  );
}
