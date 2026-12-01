import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Barlow, Barlow_Condensed } from 'next/font/google';
import { StoreProvider } from '@/lib/store';
import Shell from '@/components/Shell';
import './globals.css';

const body = Barlow({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-body' });
const head = Barlow_Condensed({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-head' });

export const metadata: Metadata = {
  title: 'Gridiron IQ',
  description: 'Player personnel and roster intelligence: roster needs, prospect evaluation, recruiting operations and NFL scout coordination.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${head.variable}`}>
      <body>
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
