'use client';

import { ReactNode } from 'react';
import { ProfileProvider } from '@/context/ProfileContext';
import ProfileSelector from './ProfileSelector';
import { usePathname } from 'next/navigation';
import { ThemeProvider } from 'next-themes';
import { ABTestProvider } from './ABTestProvider';

export default function ClientProviders({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  
  // Don't show profile selector on auth pages
  const isAuthPage = pathname?.startsWith('/auth');

  return (
    <ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem>
      <ABTestProvider>
        <ProfileProvider>
          {!isAuthPage && <ProfileSelector />}
          {children}
        </ProfileProvider>
      </ABTestProvider>
    </ThemeProvider>
  );
}
