import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'VeriGate — Federated Digital Identity Wallet',
  description:
    'Ephemeral, consent-driven identity gateway. Stream your credentials securely on demand without persistent data storage.',
  keywords: ['digital identity', 'POPIA', 'GDPR', 'zero-trust', 'consent management', 'privacy'],
  authors: [{ name: 'VeriGate Secure Systems' }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="antialiased bg-zinc-950 text-zinc-100 selection:bg-indigo-500/30 selection:text-indigo-200">
        {children}
      </body>
    </html>
  );
}
