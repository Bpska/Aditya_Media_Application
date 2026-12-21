'use client';

import { Suspense, createContext, useContext, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { HTML_LANG, isSiteLang, type SiteLang, SITE_LANG_COOKIE, tSite } from '@/lib/i18n';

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

function rememberLanguage(lang: SiteLang) {
  document.cookie = `${SITE_LANG_COOKIE}=${lang}; path=/; max-age=31536000; SameSite=Lax`;
  try {
    localStorage.setItem('aditya_site_lang', lang);
  } catch {}
}

function LanguageSync({ onLang }: { onLang: (lang: SiteLang) => void }) {
  const searchParams = useSearchParams();
  const urlLang = searchParams.get('lang');
  const router = useRouter();

  useEffect(() => {
    if (isSiteLang(urlLang)) {
      onLang(urlLang);
      rememberLanguage(urlLang);
    } else if (!document.cookie.split('; ').some((cookie) => cookie.startsWith(`${SITE_LANG_COOKIE}=`))) {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem('aditya_site_lang');
      } catch {}
      if (isSiteLang(saved)) {
        onLang(saved);
        rememberLanguage(saved);
        router.refresh();
      }
    }
  }, [urlLang, onLang, router]);

  return null;
}

export function LanguageProvider({ children, initialLang }: { children: React.ReactNode; initialLang: SiteLang }) {
  const [lang, setLangState] = useState(initialLang);
  const router = useRouter();

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
  }, [lang]);

  function setLang(next: SiteLang) {
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    setLangState(next);
    rememberLanguage(next);
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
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
