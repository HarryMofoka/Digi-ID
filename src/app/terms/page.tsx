import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms governing Citizen Wallet and Relying-Party Vendor Portal usage on VeriGate.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto px-6 pt-28 pb-20 space-y-8">
        <div className="space-y-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F5F5F7] border border-neutral-200/60 text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
            Governance &amp; Compliance
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1D1D1F] tracking-tight">
            Terms of Service
          </h1>
          <p className="text-[15px] text-[#86868B] leading-relaxed">
            Rules and responsibilities for citizens and relying-party organizations using the
            VeriGate federated identity gateway.
          </p>
        </div>

        <div className="space-y-6 text-[14px] text-[#6E6E73] leading-relaxed">
          <section className="p-6 rounded-2xl bg-[#F5F5F7] border border-neutral-200/60 space-y-2">
            <h2 className="text-[16px] font-bold text-[#1D1D1F]">1. Purpose-Bound Consent</h2>
            <p>
              Relying-party vendors may only request attributes proportionate to their declared
              purpose and category. Excess data requests are flagged to citizens and logged on the
              immutable audit trail.
            </p>
          </section>

          <section className="p-6 rounded-2xl bg-[#F5F5F7] border border-neutral-200/60 space-y-2">
            <h2 className="text-[16px] font-bold text-[#1D1D1F]">2. Ephemeral Lease Boundaries</h2>
            <p>
              Authorized streams expire automatically at the end of the approved lease window or
              immediately upon citizen revocation or registry disconnection. Vendors must not retain
              ephemeral stream responses beyond the authorized verification transaction.
            </p>
          </section>

          <section className="p-6 rounded-2xl bg-[#F5F5F7] border border-neutral-200/60 space-y-2">
            <h2 className="text-[16px] font-bold text-[#1D1D1F]">3. Organization Verification</h2>
            <p>
              Organizations must authenticate via issued API credentials and signed payloads.
              Unverified organizations are explicitly badged to citizens prior to consent approval.
            </p>
          </section>
        </div>

        <div className="flex gap-3">
          <Link
            href="/privacy"
            className="text-[13px] font-medium text-indigo-600 hover:underline"
          >
            Read Privacy Policy →
          </Link>
          <Link
            href="/security"
            className="text-[13px] font-medium text-indigo-600 hover:underline"
          >
            Explore Security Architecture →
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
