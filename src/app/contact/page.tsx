'use client';

import React, { useState } from 'react';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { Mail, CheckCircle2 } from 'lucide-react';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-2xl w-full mx-auto px-6 pt-28 pb-20 space-y-8">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F5F7] border border-neutral-200/60 text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
            <Mail className="w-3.5 h-3.5" />
            Support &amp; Vendor Onboarding
          </span>
          <h1 className="text-3xl font-bold text-[#1D1D1F] tracking-tight">Contact VeriGate</h1>
          <p className="text-[14px] text-[#86868B] leading-relaxed">
            Questions about relying-party onboarding, registry adapters, or POPIA/GDPR compliance?
            Send a note to the VeriGate security &amp; partnerships team.
          </p>
        </div>

        {submitted ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200/60 space-y-2">
            <div className="flex items-center gap-2 text-emerald-700 font-semibold text-[15px]">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Inquiry Recorded
            </div>
            <p className="text-[13px] text-emerald-800">
              Thank you, {name}. Your message has been queued for review at{' '}
              <span className="font-mono">security@verigate.io</span>.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setName('');
                setEmail('');
                setMessage('');
              }}
              className="mt-2 text-[12px] font-semibold text-emerald-700 underline"
            >
              Send another inquiry
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="p-6 rounded-[24px] bg-[#F5F5F7] border border-neutral-200/60 space-y-4"
          >
            <div>
              <label
                htmlFor="contact-name"
                className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block mb-1.5"
              >
                Full Name
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Jane Smith"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-200/60 text-[13px] text-[#1D1D1F] outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block mb-1.5"
              >
                Organization Email
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="jane@organization.org"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-200/60 text-[13px] text-[#1D1D1F] outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider block mb-1.5"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Tell us about your integration or compliance inquiry…"
                required
                rows={4}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-200/60 text-[13px] text-[#1D1D1F] outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#1D1D1F] hover:bg-[#333336] text-white text-[13px] font-semibold transition-colors"
            >
              Send Message
            </button>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
