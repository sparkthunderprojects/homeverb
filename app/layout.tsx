import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { CompareProvider } from '@/components/property/compare-provider';
import { SavedProvider } from '@/components/property/saved-provider';
import { SavedDrawer } from '@/components/property/saved-drawer';
import { AnalyticsLoader } from '@/components/analytics/analytics-loader';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Homeverb',
  description: 'Find your next home on Homeverb',
  icons: { shortcut: '/favicon.ico', icon: [{ url: '/favicon.ico', sizes: 'any' }, { url: '/icon.png', type: 'image/png', sizes: '512x512' }], apple: [{ url: '/apple-icon.png', sizes: '180x180' }] },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <SavedProvider>
          <CompareProvider>{children}</CompareProvider>
          <SavedDrawer />
          <AnalyticsLoader />
        </SavedProvider>
      </body>
    </html>
  );
}
