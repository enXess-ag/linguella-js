'use client';

import type { ReactNode } from 'react';
import { LinguellaProvider } from '@linguella/next14';

import { linguella } from './i18n';

export function Providers({ children }: { children: ReactNode }): ReactNode {
  return (
    <LinguellaProvider linguella={linguella}>{children}</LinguellaProvider>
  );
}
