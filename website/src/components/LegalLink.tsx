'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';

const ROUTES: Record<'privacy' | 'terms' | 'delete-account', string> = {
  privacy: '/privacy',
  terms: '/terms',
  'delete-account': '/delete-account',
};

export default function LegalLink({
  page,
  children,
  className,
}: {
  page: 'privacy' | 'terms' | 'delete-account';
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link href={ROUTES[page]} className={className}>
      {children}
    </Link>
  );
}
