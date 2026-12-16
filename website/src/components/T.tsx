'use client';

import { useSiteLang } from './LanguageProvider';

export default function T({ k, fallback }: { k: string; fallback?: string }) {
  const { t } = useSiteLang();
  return <>{t(k, fallback)}</>;
}
