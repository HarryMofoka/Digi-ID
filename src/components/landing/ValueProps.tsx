'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Sparkles, ArrowRight, Lock, Eye } from 'lucide-react';

export const ValueProps: React.FC = () => {
  return (
    <section id="how-it-works" className="px-6 py-20 sm:py-28">
      <div className="max-w-6xl mx-auto">
        {/* Section label */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-14"
        >
          <span className="text-[12px] font-semibold text-[#86868B] uppercase tracking-[0.12em]">
            Built Different
          </span>
          <h2 className="mt-3 text-[clamp(1.75rem,3.5vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.03em] text-[#1D1D1F]">
            Two layers. Zero compromise.
          </h2>
        </motion.div>

        {/* Asymmetric grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Card A — The Gateway (3 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-3 group"
          >
            <div className="h-full rounded-[28px] bg-[#F5F5F7] border border-neutral-200/60 p-8 sm:p-10 flex flex-col justify-between overflow-hidden relative hover:border-neutral-300/60 transition-colors duration-300">
              {/* Decorative element */}
              <div className="absolute top-8 right-8 w-48 h-48 rounded-full bg-gradient-to-br from-indigo-100/50 to-purple-100/30 blur-3xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

              <div className="relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-white border border-neutral-200/60 flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.04)] mb-6">
                  <Lock className="w-5 h-5 text-[#1D1D1F]" />
                </div>

                <h3 className="text-[24px] sm:text-[28px] font-bold text-[#1D1D1F] tracking-[-0.02em] leading-[1.15] mb-3">
                  The Gateway
                </h3>
                <p className="text-[15px] sm:text-[16px] text-[#86868B] leading-[1.6] max-w-lg">
                  VeriGate never stores your records. It creates temporary, encrypted
                  pathways between authoritative registers (like Home Affairs or your
                  bank) and verified requestors. When the session ends, the pathway
                  closes. Nothing remains. Zero data at rest means zero data to breach.
                </p>
              </div>

              {/* Visual feature pills */}
              <div className="relative z-10 mt-8 flex flex-wrap gap-2">
                {['Ephemeral Channels', 'No Data at Rest', 'Auto-Expiry', 'TLS Transit'].map(
                  (tag) => (
                    <span
                      key={tag}
                      className="inline-flex h-7 px-3 rounded-full bg-white border border-neutral-200/60 text-[11px] font-medium text-[#6E6E73] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                    >
                      {tag}
                    </span>
                  )
                )}
              </div>
            </div>
          </motion.div>

          {/* Card B — The Guardian (2 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-2 group"
          >
            <div className="h-full rounded-[28px] bg-[#1D1D1F] border border-neutral-800 p-8 sm:p-10 flex flex-col justify-between overflow-hidden relative hover:border-neutral-700 transition-colors duration-300">
              {/* Glow */}
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-64 h-40 rounded-full bg-gradient-to-t from-indigo-500/15 via-purple-500/10 to-transparent blur-3xl pointer-events-none" />

              <div className="relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center mb-6 backdrop-blur-sm">
                  <Sparkles className="w-5 h-5 text-indigo-300" />
                </div>

                <h3 className="text-[24px] sm:text-[28px] font-bold text-white tracking-[-0.02em] leading-[1.15] mb-3">
                  The Guardian
                </h3>
                <p className="text-[15px] sm:text-[16px] text-neutral-400 leading-[1.6]">
                  Before any data leaves your vault, our on-device AI scans the
                  request. It flags excessive fields, strips unnecessary data, and
                  presents a clear risk assessment—in plain English.
                </p>
              </div>

              {/* AI capability list */}
              <div className="relative z-10 mt-8 space-y-2.5">
                {[
                  'Flags data overreach instantly',
                  'Auto-masks sensitive fields',
                  'Plain-language risk reports',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-indigo-500/20 flex items-center justify-center">
                      <Shield className="w-3 h-3 text-indigo-300" />
                    </div>
                    <span className="text-[13px] text-neutral-300 font-medium">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
