'use client';

import React from 'react';
import Link from 'next/link';
import { Shield } from 'lucide-react';

const footerLinks = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Security', href: '/security' },
  { label: 'Contact', href: '/contact' },
];

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-neutral-100 bg-white">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#1D1D1F] flex items-center justify-center">
              <Shield className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-[14px] font-semibold text-[#1D1D1F] tracking-tight">
              VeriGate
            </span>
          </Link>

          {/* Links */}
          <div className="flex items-center gap-6">
            {footerLinks.map(item => (
              <Link
                key={item.label}
                href={item.href}
                className="text-[12px] text-[#86868B] hover:text-[#1D1D1F] transition-colors duration-200"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Compliance badges */}
          <div className="flex items-center gap-3 text-[11px] text-[#C7C7CC] font-medium">
            <span>POPIA</span>
            <span className="text-neutral-200">·</span>
            <span>GDPR</span>
            <span className="text-neutral-200">·</span>
            <span>Zero-Storage</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
