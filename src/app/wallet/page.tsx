'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { WalletProvider, useWallet } from '../../context/WalletContext';
import { useAuthSession } from '../../hooks/useAuthSession';
import { Dashboard } from '../../components/Dashboard';
import { ConsentNotification } from '../../components/ConsentNotification';
import {
  Shield,
  Building2,
  Timer,
  LogOut,
  AlertTriangle,
  ArrowLeft,
  KeyRound,
  User,
} from 'lucide-react';

function CitizenWalletContent({
  timeLeft,
  onLogout,
}: {
  timeLeft: number;
  onLogout: () => void;
}) {
  const { requests } = useWallet();
  const pendingCount = requests.filter(r => r.status === 'PENDING').length;

  const sessionPercent = Math.round((timeLeft / 120_000) * 100);
  const timeLeftSec = Math.ceil(timeLeft / 1000);
  const isWarning = timeLeftSec <= 30;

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
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-[13px] font-medium text-[#86868B] hover:text-[#1D1D1F] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <div className="w-px h-5 bg-neutral-200" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#1D1D1F] flex items-center justify-center shadow-sm">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <span className="text-[15px] font-semibold text-[#1D1D1F] tracking-tight hidden sm:block">
                VeriGate Wallet
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200/60 text-indigo-600 font-mono hidden md:inline-flex">
                CITIZEN RBAC
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/vendor"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200/60 bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] text-[12px] font-medium transition-all"
            >
              <Building2 className="w-3.5 h-3.5" />
              Vendor Portal
            </Link>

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
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200/60 bg-white text-[#86868B] hover:text-[#1D1D1F] hover:border-neutral-300 text-[12px] font-medium transition-all shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── CITIZEN IDENTITY WALLET WORKSPACE ── */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-500" />
            <h1 className="text-[12px] font-semibold text-[#86868B] uppercase tracking-wider">
              Citizen Identity Wallet
            </h1>
            {pendingCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-500 border border-red-200/60">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                {pendingCount} pending
              </span>
            )}
          </div>
          <Link
            href="/vendor"
            className="md:hidden text-[12px] font-medium text-indigo-600 hover:underline"
          >
            Vendor Portal →
          </Link>
        </div>

        <Dashboard />
      </main>

      <footer className="border-t border-neutral-200/60 bg-white px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] text-[#C7C7CC] font-mono">
          <span>VeriGate v1.0.2 — Zero-Trust Citizen Vault</span>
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
  const {
    isAuthenticated,
    isLoadingSession,
    sessionTimedOut,
    timeLeft,
    logout,
    login,
  } = useAuthSession({
    timeoutMs: 120_000,
    requiredRole: 'CITIZEN',
  });

  const [citizenId, setCitizenId] = useState('CIT-890712-4084');
  const [pin, setPin] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    const result = await login({ role: 'CITIZEN', citizenId, pin });
    if (!result.ok) {
      setAuthError(result.error || 'Authentication failed.');
    } else {
      setPin('');
    }
    setSubmitting(false);
  };

  if (isLoadingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] text-sm text-[#86868B]">
        Verifying secure session…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] p-6">
        <div className="max-w-md w-full bg-white rounded-[24px] border border-neutral-200/60 p-7 shadow-[0_12px_40px_rgba(0,0,0,0.06)] space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#1D1D1F] shadow-md mx-auto">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-[#1D1D1F]">
              {sessionTimedOut ? 'Session Expired' : 'Sign in to Citizen Vault'}
            </h1>
            <p className="text-[13px] text-[#86868B] leading-relaxed">
              {sessionTimedOut
                ? 'Your VeriGate session timed out after 2 minutes of inactivity. All ephemeral data streams have been flushed.'
                : 'Authenticate with your Citizen Wallet ID and Security PIN to inspect your linked registries, audit ledger, and consent requests.'}
            </p>
          </div>

          {sessionTimedOut && (
            <div className="p-3.5 bg-amber-50 border border-amber-200/60 rounded-2xl text-xs text-amber-700 leading-relaxed flex gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
              <span>
                No identity records were stored locally during your session per POPIA compliance.
              </span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="wallet-citizen-id"
                className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block mb-1.5"
              >
                Citizen Wallet ID
              </label>
              <div className="flex items-center gap-2 bg-[#F5F5F7] border border-neutral-200/60 rounded-2xl px-3.5 py-2.5">
                <User className="w-4 h-4 text-[#86868B]" />
                <input
                  id="wallet-citizen-id"
                  type="text"
                  value={citizenId}
                  onChange={e => setCitizenId(e.target.value)}
                  className="bg-transparent text-[13px] text-[#1D1D1F] w-full outline-none font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="wallet-pin"
                className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block mb-1.5"
              >
                Vault Security PIN
              </label>
              <div className="flex items-center gap-2 bg-[#F5F5F7] border border-neutral-200/60 rounded-2xl px-3.5 py-2.5">
                <KeyRound className="w-4 h-4 text-[#86868B]" />
                <input
                  id="wallet-pin"
                  type="password"
                  value={pin}
                  onChange={e => setPin(e.target.value)}
                  placeholder="Enter Vault PIN"
                  className="bg-transparent text-[13px] text-[#1D1D1F] w-full outline-none font-mono"
                  required
                />
              </div>
              <p className="text-[11px] text-[#86868B] mt-1.5">
                Sandbox credentials: <code className="font-mono text-[#1D1D1F]">CIT-890712-4084</code> / PIN{' '}
                <code className="font-mono text-[#1D1D1F]">408489</code>
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 bg-red-50 border border-red-200/60 rounded-xl text-[12px] text-red-600"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-2xl bg-[#1D1D1F] hover:bg-[#333336] disabled:opacity-40 text-sm font-semibold text-white transition-colors shadow-md"
            >
              {submitting ? 'Verifying…' : 'Unlock Citizen Vault'}
            </button>
          </form>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-between text-[12px]">
            <Link href="/" className="text-[#86868B] hover:text-[#1D1D1F] transition-colors">
              ← Back to Home
            </Link>
            <Link
              href="/vendor"
              className="text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
            >
              Relying-Party Vendor Portal →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <WalletProvider>
      <CitizenWalletContent
        timeLeft={timeLeft}
        onLogout={() => void logout('user-logout')}
      />
    </WalletProvider>
  );
}
