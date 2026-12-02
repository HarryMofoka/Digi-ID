'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export const HeroHeader: React.FC = () => {
  return (
    <section className="relative pt-32 pb-8 sm:pt-40 sm:pb-12 px-6">
      <div className="max-w-4xl mx-auto text-center">
        {/* Eyebrow badge */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center gap-2 mb-6"
        >
          <span className="inline-flex items-center gap-1.5 h-7 px-3.5 rounded-full bg-[#F5F5F7] border border-neutral-200/60 text-[12px] font-medium text-[#86868B]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Now in Public Beta
          </span>
        </motion.div>

        {/* Main heading */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="text-[clamp(2.25rem,5.5vw,4.25rem)] font-bold leading-[1.06] tracking-[-0.035em] text-[#1D1D1F]"
        >
          Your identity.
          <br />
          Under your absolute&nbsp;control.
        </motion.h1>

        {/* Subheader */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 max-w-2xl mx-auto text-[clamp(1rem,1.8vw,1.25rem)] leading-[1.55] text-[#86868B] font-normal"
        >
          An AI-powered, zero-storage digital identity wallet that catches data
          overreach before it happens. Securely stream verified records instantly.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Link
            href="/wallet"
            className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-[#1D1D1F] text-white text-[15px] font-medium hover:bg-[#333336] active:scale-[0.97] transition-all duration-200 shadow-md shadow-black/5"
          >
            Create Digital&nbsp;ID
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-1 text-[15px] font-medium text-[#0066CC] hover:text-[#004499] transition-colors duration-200 group"
          >
            See how privacy works
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-200" />
          </a>
        </motion.div>
      </div>
    </section>
  );
};
