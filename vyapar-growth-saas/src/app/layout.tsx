import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Vyapar Growth SaaS — BharatFlow AI',
  description: 'Multi-tenant RTO, SPF & D2C COD-to-Prepaid automation for Indian e-commerce sellers.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
