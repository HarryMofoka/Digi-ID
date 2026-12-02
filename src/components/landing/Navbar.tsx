'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Shield } from 'lucide-react';

const navLinks = [
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'For Vendors', href: '/vendor' },
  { label: 'Security', href: '/security' },
];

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      aria-label="Primary navigation"
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/70 backdrop-blur-xl border-b border-neutral-200/60 shadow-[0_1px_3px_rgba(0,0,0,0.04)]'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        {/* Logo mark */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-xl bg-[#1D1D1F] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-300">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="text-[15px] font-semibold text-[#1D1D1F] tracking-tight">
            VeriGate
          </span>
        </Link>

        {/* Center links */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map(item => (
            <Link
              key={item.label}
              href={item.href}
              className="text-[13px] font-medium text-[#86868B] hover:text-[#1D1D1F] transition-colors duration-200"
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* CTA */}
        <Link
          href="/wallet"
          className="inline-flex items-center gap-1.5 h-9 px-5 rounded-full bg-[#1D1D1F] text-white text-[13px] font-medium hover:bg-[#333336] active:scale-[0.97] transition-all duration-200 shadow-sm"
        >
          Launch Wallet
        </Link>
      </div>
    </nav>
  );
};
