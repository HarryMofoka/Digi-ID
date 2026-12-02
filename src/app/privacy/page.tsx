import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { ShieldCheck, Lock, EyeOff } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How VeriGate enforces zero-persistent-PII architecture and POPIA/GDPR data minimization.',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto px-6 pt-28 pb-20 space-y-10">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F5F7] border border-neutral-200/60 text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
            POPIA &amp; GDPR Aligned
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1D1D1F] tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-[15px] text-[#86868B] leading-relaxed">
            VeriGate is engineered around a Zero-Storage Gateway model: we coordinate consent
            receipts and ephemeral attribute streams without persisting raw citizen PII at rest.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {[
            {
              icon: EyeOff,
              title: 'Zero Persistent PII',
              body: 'Attributes stay at authoritative registries (Home Affairs, SAPS, UCT, FNB, DMV) and are streamed only in memory for approved lease durations.',
            },
            {
              icon: ShieldCheck,
              title: 'AI Data Minimization',
              body: 'Every vendor request is evaluated by the AI Privacy Guardian for category-specific overreach before you approve access.',
            },
            {
              icon: Lock,
              title: 'Instant Revocation',
              body: 'Disconnecting a registry or revoking an active stream immediately invalidates server-side lease tokens.',
            },
          ].map(card => (
            <div
              key={card.title}
              className="rounded-2xl bg-[#F5F5F7] border border-neutral-200/60 p-5 space-y-2"
            >
              <card.icon className="w-5 h-5 text-indigo-600" />
              <h2 className="text-[15px] font-bold text-[#1D1D1F]">{card.title}</h2>
              <p className="text-[13px] text-[#6E6E73] leading-relaxed">{card.body}</p>
            </div>
          ))}
        </div>

        <section className="space-y-4 text-[14px] text-[#6E6E73] leading-relaxed">
          <h2 className="text-lg font-bold text-[#1D1D1F]">What VeriGate Stores</h2>
          <p>
            To provide tamper-evident auditability, VeriGate records non-PII operational metadata:
            request identifiers, vendor verification metadata, field scope IDs, SHA-256 consent
            receipts, and hash-chained audit events. Decrypted citizen attribute values are never
            written to databases, cookies, or browser storage.
          </p>
          <div className="pt-2">
            <Link
              href="/wallet"
              className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-[13px] font-medium hover:bg-[#333336] transition-colors"
            >
              Open Citizen Wallet
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
