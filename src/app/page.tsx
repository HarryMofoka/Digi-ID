'use client';

import React, { useState } from 'react';
import { WalletProvider, useWallet } from '../context/WalletContext';
import { useAuthSession } from '../hooks/useAuthSession';
import { Dashboard } from '../components/Dashboard';
import { ConsentNotification } from '../components/ConsentNotification';
import { VendorPortal } from '../components/VendorPortal';
import {
  Shield,
  Building2,
  Timer,
  LogOut,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';

/* ─────────────────────────────────────────────
   Inner App (needs WalletProvider context)
───────────────────────────────────────────── */
function AppInner() {
  const { requests } = useWallet();
  const pendingCount = requests.filter(r => r.status === 'PENDING').length;

  const [activeView, setActiveView] = useState<'citizen' | 'vendor'>('citizen');

  // SECURITY GUARDRAIL: Session timeout hook (2-minute inactivity auto-logout)
  const { isAuthenticated, timeLeft, logout, login } = useAuthSession({
    timeoutMs: 120_000,
  });

  // Progress % for the session countdown bar
  const sessionPercent = Math.round((timeLeft / 120_000) * 100);
  const timeLeftSec = Math.ceil(timeLeft / 1000);
  const isWarning = timeLeftSec <= 30;

  /* ── Logged-out screen ── */
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-6">
        <div className="max-w-sm w-full text-center space-y-6">
          {/* Logo */}
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-xl mx-auto">
            <Shield className="w-8 h-8 text-indigo-400" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white">Session Expired</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Your VeriGate session has timed out after 2 minutes of inactivity.
              All ephemeral data streams have been securely flushed.
            </p>
          </div>

          <div className="p-4 bg-amber-950/40 border border-amber-900/50 rounded-xl text-xs text-amber-300 leading-relaxed text-left flex gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <span>
              <strong>Security Notice:</strong> No identity records were stored
              locally during this session. All transit data was held exclusively
              in memory per POPIA compliance requirements.
            </span>
          </div>

          <button
            onClick={login}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-colors shadow-lg"
          >
            Re-authenticate to VeriGate
          </button>
        </div>
      </div>
    );
  }

  /* ── Main authenticated app ── */
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">

      {/* ── SESSION COUNTDOWN BAR ── */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <div
          className="session-bar"
          style={{ width: `${sessionPercent}%` }}
        />
      </div>

      {/* ── TOP NAVIGATION ── */}
      <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80 px-4 sm:px-6">
        <div className="max-w-[1600px] mx-auto h-14 flex items-center justify-between gap-4">

          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-600 shadow-lg shadow-indigo-500/25">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold text-white tracking-tight hidden sm:block">
              VeriGate
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 font-mono hidden md:inline-flex">
              ZERO-TRUST v1.0
            </span>
          </div>

          {/* View Toggle Tabs */}
          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-1 gap-1">
            <button
              onClick={() => setActiveView('citizen')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeView === 'citizen'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Citizen Wallet
              {pendingCount > 0 && (
                <span className="ml-1 flex items-center justify-center w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold">
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveView('vendor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeView === 'vendor'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Vendor Portal
            </button>
          </div>

          {/* Right-side controls */}
          <div className="flex items-center gap-3">
            {/* Session timer */}
            <div
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-all ${
                isWarning
                  ? 'bg-red-950/60 border-red-900/60 text-red-400 animate-pulse-fast'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              {Math.floor(timeLeftSec / 60)}:{String(timeLeftSec % 60).padStart(2, '0')}
            </div>

            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white hover:border-zinc-700 text-xs font-medium transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── SPLIT DESKTOP LAYOUT ── */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6">

        {/* On large screens: show both panels side-by-side */}
        <div className="hidden lg:grid lg:grid-cols-2 gap-6">
          {/* Citizen Panel */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 text-indigo-400" />
              <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                Citizen Identity Wallet
              </h2>
              {pendingCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-red-950 text-red-400 border border-red-900 animate-pulse-fast">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                  {pendingCount} pending consent
                </span>
              )}
            </div>
            <Dashboard />
          </section>

          {/* Vendor Panel */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="w-4 h-4 text-zinc-400" />
              <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                Vendor Request Portal
              </h2>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
              <span className="text-[10px] text-zinc-500">Submit a request to trigger the Consent Drawer →</span>
            </div>
            <VendorPortal />
          </section>
        </div>

        {/* On mobile/tablet: tab-driven single view */}
        <div className="lg:hidden">
          {activeView === 'citizen' ? (
            <div className="animate-fadeIn">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-4 h-4 text-indigo-400" />
                <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                  Citizen Identity Wallet
                </h2>
              </div>
              <Dashboard />
            </div>
          ) : (
            <div className="animate-fadeIn">
              <div className="flex items-center gap-2 mb-4">
                <Building2 className="w-4 h-4 text-zinc-400" />
                <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                  Vendor Request Portal
                </h2>
              </div>
              <VendorPortal />
            </div>
          )}
        </div>
      </main>

      {/* ── FOOTER ── */}
      <footer className="border-t border-zinc-800/60 px-6 py-4">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] text-zinc-600 font-mono">
          <span>VeriGate Federated Identity Gateway v1.0.2 — Zero-Trust Architecture</span>
          <span className="flex items-center gap-3">
            <span>POPIA Compliant</span>
            <span>•</span>
            <span>GDPR Aligned</span>
            <span>•</span>
            <span>No Persistent PII Storage</span>
          </span>
        </div>
      </footer>

      {/* ── GLOBAL CONSENT NOTIFICATION OVERLAY ── */}
      {/* Renders on top of everything when a PENDING request exists */}
      <ConsentNotification />
    </div>
  );
}

/* ─────────────────────────────────────────────
   Page Root — wraps with WalletProvider
───────────────────────────────────────────── */
export default function Page() {
  return (
    <WalletProvider>
      <AppInner />
    </WalletProvider>
  );
}
