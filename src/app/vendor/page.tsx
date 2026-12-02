'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { WalletProvider } from '../../context/WalletContext';
import { useAuthSession } from '../../hooks/useAuthSession';
import { VendorPortal } from '../../components/VendorPortal';
import type { Vendor } from '../../types/identity';
import {
  ArrowLeft,
  Building2,
  KeyRound,
  LogOut,
  Shield,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

const SANDBOX_API_KEY_HINTS: Record<string, string> = {
  'v-primehire': 'vg_key_primehire_92a4',
  'v-metrohosp': 'vg_key_metrohosp_98b1',
  'v-capitalbk': 'vg_key_capitalbk_95c7',
  'v-securedrv': 'vg_key_securedrv_89d3',
};

export default function VendorPage() {
  const {
    isAuthenticated,
    isLoadingSession,
    subjectId,
    displayName,
    login,
    logout,
  } = useAuthSession({
    timeoutMs: 600_000,
    requiredRole: 'VENDOR',
  });

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendorId, setVendorId] = useState('v-primehire');
  const [apiKey, setApiKey] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/vendors')
      .then(r => (r.ok ? r.json() : null))
      .then((data: { vendors?: Vendor[] } | null) => {
        if (data?.vendors) setVendors(data.vendors);
      })
      .catch(() => {});
  }, []);

  const handleVendorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    const result = await login({ role: 'VENDOR', vendorId, apiKey });
    if (!result.ok) {
      setAuthError(result.error || 'Vendor authentication failed.');
    } else {
      setApiKey('');
    }
    setSubmitting(false);
  };

  if (isLoadingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] text-sm text-[#86868B]">
        Verifying organization session…
      </div>
    );
  }

  if (!isAuthenticated) {
    const selectedVendor = vendors.find(v => v.id === vendorId);
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] p-6">
        <div className="max-w-md w-full bg-white rounded-[24px] border border-neutral-200/60 p-7 shadow-[0_12px_40px_rgba(0,0,0,0.06)] space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#1D1D1F] shadow-md mx-auto">
              <Building2 className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-[#1D1D1F]">Relying-Party Vendor Portal</h1>
            <p className="text-[13px] text-[#86868B] leading-relaxed">
              Sign in with your registered organization ID and API key to dispatch signed consent requests and read active ephemeral streams.
            </p>
          </div>

          <form onSubmit={handleVendorLogin} className="space-y-4">
            <div>
              <label
                htmlFor="vendor-org-select"
                className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block mb-1.5"
              >
                Registered Organization
              </label>
              <select
                id="vendor-org-select"
                value={vendorId}
                onChange={e => setVendorId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-neutral-200/60 text-[13px] text-[#1D1D1F] outline-none"
              >
                {(vendors.length > 0
                  ? vendors
                  : [
                      { id: 'v-primehire', name: 'PrimeHire Recruiters', category: 'EMPLOYER', trustScore: 92, verified: true },
                      { id: 'v-metrohosp', name: 'Metro General Hospital', category: 'HOSPITAL', trustScore: 98, verified: true },
                      { id: 'v-capitalbk', name: 'Capital Trust Bank', category: 'FINANCIAL', trustScore: 95, verified: true },
                      { id: 'v-securedrv', name: 'SecureDrive Insurance', category: 'OTHER', trustScore: 89, verified: false },
                    ]
                ).map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.category}) — {v.verified ? 'Verified' : 'Unverified'}
                  </option>
                ))}
              </select>
            </div>

            {selectedVendor && !selectedVendor.verified && (
              <div className="p-3 bg-amber-50 border border-amber-200/60 rounded-xl text-[11px] text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  This organization is marked <strong>Unverified</strong> in the server trust directory (trust score {selectedVendor.trustScore}%).
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="vendor-api-key"
                className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block mb-1.5"
              >
                Organization API Key
              </label>
              <div className="flex items-center gap-2 bg-[#F5F5F7] border border-neutral-200/60 rounded-2xl px-3.5 py-2.5">
                <KeyRound className="w-4 h-4 text-[#86868B]" />
                <input
                  id="vendor-api-key"
                  type="password"
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  placeholder="Enter organization API key"
                  className="bg-transparent text-[13px] text-[#1D1D1F] w-full outline-none font-mono"
                  required
                />
              </div>
              <p className="text-[11px] text-[#86868B] mt-1.5">
                Sandbox API key for <code className="font-mono text-[#1D1D1F]">{vendorId}</code>:{' '}
                <code className="font-mono text-[#1D1D1F]">
                  {SANDBOX_API_KEY_HINTS[vendorId] || 'vg_key_...'}
                </code>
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
              {submitting ? 'Authenticating…' : 'Authenticate Organization'}
            </button>
          </form>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-between text-[12px]">
            <Link href="/" className="text-[#86868B] hover:text-[#1D1D1F] transition-colors">
              ← Back to Home
            </Link>
            <Link
              href="/wallet"
              className="text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
            >
              Citizen Identity Wallet →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <WalletProvider>
      <div className="min-h-screen bg-[#F5F5F7] flex flex-col">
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
                  <Building2 className="w-4 h-4 text-white" />
                </div>
                <span className="text-[15px] font-semibold text-[#1D1D1F] tracking-tight hidden sm:block">
                  {displayName || 'Vendor Portal'}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/60 text-emerald-700 font-mono hidden md:inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> VENDOR RBAC
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/wallet"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200/60 bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] text-[12px] font-medium transition-all"
              >
                <Shield className="w-3.5 h-3.5" />
                Citizen Wallet
              </Link>
              <button
                onClick={() => void logout('user-logout')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200/60 bg-white text-[#86868B] hover:text-[#1D1D1F] hover:border-neutral-300 text-[12px] font-medium transition-all shadow-sm"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Log Out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-4 h-4 text-indigo-500" />
            <h1 className="text-[12px] font-semibold text-[#86868B] uppercase tracking-wider">
              Authenticated Vendor Request &amp; Stream Portal
            </h1>
          </div>
          <VendorPortal authenticatedVendorId={subjectId || undefined} />
        </main>
      </div>
    </WalletProvider>
  );
}
