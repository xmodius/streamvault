import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ClientProviders from '@/components/ClientProviders';
import { GoogleAnalytics } from '@next/third-parties/google';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'StreamVault — Watch. Discover. Binge.',
  description:
    'StreamVault is your premium streaming destination. Watch thousands of movies, series, and originals in stunning 4K quality.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ClientProviders>
          <Navbar />
          <main>{children}</main>
          <Footer />
        </ClientProviders>
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID || 'G-PLACEHOLDER'} />
      </body>
    </html>
  );
}
