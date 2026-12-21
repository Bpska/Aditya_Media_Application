'use client';

import { Fragment, type ReactNode } from 'react';
import { useSiteLang } from './LanguageProvider';

export default function T({ k, fallback, values }: {
  k: string;
  fallback?: string;
  values?: Record<string, ReactNode>;
}) {
  const { t } = useSiteLang();
  const message = t(k, fallback);
  if (!values) return message;

  return message.split(/(\{\w+\})/).map((part, index) => (
    <Fragment key={index}>{index % 2 === 0 ? part : values[part.slice(1, -1)]}</Fragment>
  ));
}
