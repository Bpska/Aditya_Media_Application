'use client';

import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { api } from '@/lib/client';
import { imagePreviewUrl } from './ImageLibrary';

export type Appearance = {
  accent: string | null;
  background: string | null;
  image: string | null;
  showClock: boolean;
  showTimer: boolean;
  timerMinutes: number;
};

export const defaultAppearance: Appearance = {
  accent: null, background: null, image: null, showClock: true, showTimer: true, timerMinutes: 25,
};

type AppearanceContext = {
  appearance: Appearance;
  loaded: boolean;
  error: string;
  apply: (appearance: Appearance) => void;
};

const Context = createContext<AppearanceContext>({
  appearance: defaultAppearance, loaded: false, error: '', apply: () => {},
});

export function usePanelAppearance() {
  return useContext(Context);
}

export default function PanelAppearance({ children }: { children: ReactNode }) {
  const [appearance, apply] = useState(defaultAppearance);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api<Partial<Appearance>>('admin/panel-appearance', { signal: controller.signal })
      .then((saved) => {
        if (controller.signal.aborted) return;
        apply({ ...defaultAppearance, ...saved });
        setLoaded(true);
      })
      .catch((err: Error) => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, []);

  const style = {
    '--panel-accent': appearance.accent ?? undefined,
    '--panel-background': appearance.background ?? undefined,
    '--panel-image': appearance.image && /^\/media\/[0-9a-f-]{36}\/image$/i.test(appearance.image)
      ? `url("${imagePreviewUrl(appearance.image)}")`
      : undefined,
  } as CSSProperties;
  return (
    <Context.Provider value={{ appearance, apply, loaded, error }}>
      <div className="panel-frame flex min-h-screen bg-page" style={style}>{children}</div>
    </Context.Provider>
  );
}
