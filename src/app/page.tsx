'use client';

import React from 'react';
import { Navbar } from '../components/landing/Navbar';
import { HeroHeader } from '../components/landing/HeroHeader';
import { InteractiveDashboardCanvas } from '../components/landing/InteractiveDashboardCanvas';
import { ValueProps } from '../components/landing/ValueProps';
import { Footer } from '../components/landing/Footer';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <HeroHeader />
      <InteractiveDashboardCanvas />
      <ValueProps />
      <Footer />
    </div>
  );
}
