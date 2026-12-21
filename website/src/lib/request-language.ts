import { cookies, headers } from 'next/headers';
import { isSiteLang, normalizeLang, SITE_LANG_COOKIE, SITE_LANG_HEADER } from './i18n';

export async function getRequestLanguage(queryLang?: string | string[]) {
  if (isSiteLang(queryLang)) return queryLang;
  const headerLang = (await headers()).get(SITE_LANG_HEADER);
  if (isSiteLang(headerLang)) return headerLang;
  return normalizeLang((await cookies()).get(SITE_LANG_COOKIE)?.value);
}
