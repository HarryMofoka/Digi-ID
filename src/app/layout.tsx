import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://verigate.io';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'VeriGate — Federated Digital Identity Wallet',
    template: '%s | VeriGate',
  },
  description:
    'Ephemeral, consent-driven identity gateway. Stream your credentials securely on demand without persistent data storage.',
  keywords: ['digital identity', 'POPIA', 'GDPR', 'zero-trust', 'consent management', 'privacy'],
  authors: [{ name: 'VeriGate Secure Systems' }],
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'VeriGate',
    title: 'VeriGate — Federated Digital Identity Wallet',
    description:
      'Zero-storage digital identity wallet that catches data overreach before it happens and streams verified records ephemerally.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VeriGate — Federated Digital Identity Wallet',
    description:
      'Zero-storage digital identity wallet with AI Privacy Guardian and SHA-256 consent receipts.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased selection:bg-indigo-500/30">
        {children}
      </body>
    </html>
  );
}
