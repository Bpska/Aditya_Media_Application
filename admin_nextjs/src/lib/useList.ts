'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from './client';

export type Paged<T> = { items: T[]; total: number; page: number; limit: number };

export function useList<T>(path: string, params: Record<string, string | number | undefined>) {
  const [data, setData] = useState<Paged<T> | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(params);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(JSON.parse(key))) if (v !== undefined && v !== '') qs.set(k, String(v));
    try { setData(await api<Paged<T>>(`${path}?${qs}`)); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, [path, key]);

  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: load };
}
