'use client';

import type { ReactNode } from 'react';
import { PUBLIC_API } from '@/lib/api';
import { useSiteLang } from './LanguageProvider';

export default function LegalLink({ page, children, className }: {
  page: 'privacy' | 'terms' | 'delete-account';
  children: ReactNode;
  className?: string;
}) {
  const { lang } = useSiteLang();

  return (
    <a href={`${PUBLIC_API}/legal/${page}?lang=${lang}`} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  );
}
