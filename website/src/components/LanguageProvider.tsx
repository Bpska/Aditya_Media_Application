'use client';

import { Suspense, createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { normalizeLang, SiteLang, tSite } from '@/lib/i18n';

type LangCtx = {
  lang: SiteLang;
  setLang: (next: SiteLang) => void;
  t: (key: string, fallback?: string) => string;
};

const LanguageContext = createContext<LangCtx>({
  lang: 'en',
  setLang: () => {},
  t: (k, fb) => fb ?? k,
});

function LanguageSync({
  onLang,
}: {
  onLang: (lang: SiteLang) => void;
}) {
  const searchParams = useSearchParams();
  const urlLang = searchParams.get('lang');

  useEffect(() => {
    if (urlLang === 'od' || urlLang === 'hi' || urlLang === 'en') {
      onLang(urlLang);
      try {
        localStorage.setItem('aditya_site_lang', urlLang);
      } catch {}
    } else {
      try {
        const saved = localStorage.getItem('aditya_site_lang');
        if (saved === 'od' || saved === 'hi' || saved === 'en') {
          onLang(saved);
        }
      } catch {}
    }
  }, [urlLang, onLang]);

  return null;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SiteLang>('en');
  const router = useRouter();
  const pathname = usePathname();

  function setLang(next: SiteLang) {
    const normalized = normalizeLang(next);
    setLangState(normalized);
    try {
      localStorage.setItem('aditya_site_lang', normalized);
      document.cookie = `aditya_lang=${normalized}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {}
    router.replace(`${pathname}?lang=${normalized}`, { scroll: false });
    router.refresh();
  }

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t: (key, fallback) => tSite(lang, key, fallback),
      }}
    >
      <Suspense fallback={null}>
        <LanguageSync onLang={setLangState} />
      </Suspense>
      {children}
    </LanguageContext.Provider>
  );
}

export function useSiteLang() {
  return useContext(LanguageContext);
}
