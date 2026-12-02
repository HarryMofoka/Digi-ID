import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { Shield, Fingerprint, KeyRound, FileCheck2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Security Architecture',
  description:
    'Cryptographic SHA-256 ledger chaining, WebAuthn step-up verification, and RBAC isolation in VeriGate.',
};

export default function SecurityPage() {
  const pillars = [
    {
      icon: Fingerprint,
      title: 'WebAuthn / Passkey Step-Up',
      desc: 'Consent approvals require a server-issued cryptographic challenge verified via WebAuthn PublicKeyCredential (with PIN fallback for unsupported devices).',
    },
    {
      icon: FileCheck2,
      title: 'SHA-256 Hash-Chained Audit Ledger',
      desc: 'Every authentication, consent receipt, stream issuance, and revocation is chained with SHA-256 over the previous block hash and verified server-side.',
    },
    {
      icon: KeyRound,
      title: 'Signed Ephemeral Stream Tokens',
      desc: 'Approved leases mint HMAC-SHA256 tokens bound to exact field scopes and expiration timestamps enforced server-side on every stream read.',
    },
    {
      icon: Shield,
      title: 'Citizen & Vendor RBAC Isolation',
      desc: 'Citizen vaults (/wallet) and relying-party portals (/vendor) run under separate authenticated roles backed by HTTP-only session cookies.',
    },
  ];

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto px-6 pt-28 pb-20 space-y-10">
        <div className="space-y-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/60 text-[11px] font-semibold text-indigo-600 uppercase tracking-wider">
            Zero-Trust Security
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1D1D1F] tracking-tight">
            Security Architecture
          </h1>
          <p className="text-[15px] text-[#86868B] leading-relaxed">
            VeriGate combines cryptographic receipts, strict role isolation, and ephemeral lease
            enforcement so citizens retain verifiable sovereignty over their identity records.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {pillars.map(p => (
            <div
              key={p.title}
              className="rounded-2xl bg-[#F5F5F7] border border-neutral-200/60 p-6 space-y-2.5"
            >
              <div className="w-10 h-10 rounded-xl bg-white border border-neutral-200/60 flex items-center justify-center">
                <p.icon className="w-5 h-5 text-[#1D1D1F]" />
              </div>
              <h2 className="text-[16px] font-bold text-[#1D1D1F]">{p.title}</h2>
              <p className="text-[13px] text-[#6E6E73] leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/wallet"
            className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-[13px] font-medium hover:bg-[#333336] transition-colors"
          >
            Launch Citizen Wallet
          </Link>
          <Link
            href="/vendor"
            className="inline-flex items-center px-5 py-2.5 rounded-full border border-neutral-200 text-[#1D1D1F] text-[13px] font-medium hover:bg-[#F5F5F7] transition-colors"
          >
            Open Vendor Portal
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
