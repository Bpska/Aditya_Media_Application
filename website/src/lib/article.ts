import type { SiteLang } from './i18n';

type Category = { nameEn: string; nameOd: string; nameHi: string };

export type WebsiteArticle = {
  id: string;
  slug: string;
  kind: 'blog' | 'post';
  title: string;
  summary: string | null;
  body: string;
  language: SiteLang;
  publishedAt: string | null;
  viewCount: number;
  category?: Category | null;
  author?: { name: string | null } | null;
  coverMedia?: { cdnUrl: string | null } | null;
  audioMedia?: { cdnUrl: string | null } | null;
};

const CATEGORY_FIELD = { en: 'nameEn', od: 'nameOd', hi: 'nameHi' } as const;
export const ARTICLE_LANGUAGE = { en: 'English', od: 'Odia', hi: 'Hindi' } as const;

export function articleCategory(category: WebsiteArticle['category'], lang: SiteLang) {
  return category?.[CATEGORY_FIELD[lang]] || category?.nameEn || category?.nameOd;
}
