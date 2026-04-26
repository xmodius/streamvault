'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { analytics } from '@/lib/analytics';
import { getCookie } from 'cookies-next';

interface ABTestContextType {
  getVariant: (testName: string) => string;
}

const ABTestContext = createContext<ABTestContextType>({ getVariant: () => 'control' });

export function useABTest(testName: string) {
  const ctx = useContext(ABTestContext);
  return ctx.getVariant(testName);
}

// Simple hash function for consistent variant assignment
const hashString = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0; 
  }
  return Math.abs(hash);
};

export function ABTestProvider({ children }: { children: ReactNode }) {
  const [sessionId, setSessionId] = useState<string>('');
  
  useEffect(() => {
    // Only access cookies on client to avoid hydration mismatch
    setSessionId((getCookie('analytics_session_id') as string) || 'fallback-id');
  }, []);

  const getVariant = (testName: string) => {
    if (!sessionId) return 'control';
    
    // Example logic: 50/50 split based on hash
    const combined = `${testName}-${sessionId}`;
    const variant = hashString(combined) % 2 === 0 ? 'A' : 'B';

    // Track exposure once per session/test
    const exposedKey = `ab_exposed_${testName}`;
    if (!sessionStorage.getItem(exposedKey)) {
      analytics.track('ab_test_exposure', undefined, { testName, variant });
      sessionStorage.setItem(exposedKey, 'true');
    }

    return variant;
  };

  return (
    <ABTestContext.Provider value={{ getVariant }}>
      {children}
    </ABTestContext.Provider>
  );
}
