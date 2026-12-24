export const SERVER_API = process.env.API_BASE_URL ?? 'http://127.0.0.1:5100/api/v1';
export const PUBLIC_API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5100/api/v1';

export function mediaUrl(src?: string | null): string | null {
  if (!src) return null;
  const trimmed = src.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/media/')) {
    return `${PUBLIC_API.replace(/\/$/, '')}${trimmed}`;
  }
  if (trimmed.startsWith('/api/v1/media/')) {
    return `${PUBLIC_API.replace(/\/api\/v\d+\/?$/, '')}${trimmed}`;
  }
  return trimmed;
}

export async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API}${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as T;
  } catch {
    return null;
  }
}

export async function clientGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${PUBLIC_API}${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as T;
  } catch {
    return null;
  }
}

export type WebsiteCmsService = {
  title: string;
  badge: string;
  desc: string;
  icon: string;
};

export type WebsiteCmsVideo = {
  title: string;
  category?: string;
  meta: string;
  url: string;
  thumb?: string;
};

export type WebsiteCmsLinkItem = {
  label: string;
  href: string;
};

export type WebsiteCmsLinks = {
  appDownloadUrl?: string;
  youtube?: string;
  instagram?: string;
  facebook?: string;
  whatsapp?: string;
  heroSecondaryLabel?: string;
  heroSecondaryUrl?: string;
  navLinks?: WebsiteCmsLinkItem[];
  footerLinks?: WebsiteCmsLinkItem[];
};

export type WebsiteCmsFaq = {
  q: string;
  a: string;
};

export type WebsiteCmsSections = {
  showHero?: boolean;
  showStats?: boolean;
  showAchievements?: boolean;
  showHighlights?: boolean;
  showServices?: boolean;
  showBlogs?: boolean;
  showVideos?: boolean;
  showAppShowcase?: boolean;
  showFaqs?: boolean;
};

export type WebsiteCmsStat = {
  value: string;
  label: string;
};

export type WebsiteCmsAchievement = {
  title: string;
  subtitle: string;
  year: string;
  image?: string;
  link?: string;
};

export type WebsiteCmsAbout = {
  headline?: string;
  description?: string;
  gstin?: string;
  address?: string;
  email?: string;
  phone?: string;
};

export type WebsiteCmsPageCopy = {
  heroKicker?: string;
  heroAccent?: string;
  servicesBadge?: string;
  servicesTitle?: string;
  servicesSubtitle?: string;
  mediaBadge?: string;
  mediaTitle?: string;
  mediaSubtitle?: string;
  blogBadge?: string;
  blogTitle?: string;
  blogSubtitle?: string;
};

export type WebsiteCmsConfig = {
  'website.heroDesktopImages'?: unknown;
  'website.heroMobileImages'?: unknown;
  'website.pageImages'?: Partial<Record<'homeHero' | 'home' | 'about' | 'services' | 'media' | 'blog', string | null>>;
  'website.mediaBranches'?: WebsiteMediaBranch[];
  'website.pageCopy'?: WebsiteCmsPageCopy;
  'website.logoUrl'?: string;
  'website.heroTitle'?: string;
  'website.heroSubtitle'?: string;
  'website.sections'?: WebsiteCmsSections;
  'website.stats'?: WebsiteCmsStat[];
  'website.achievements'?: WebsiteCmsAchievement[];
  'website.services'?: WebsiteCmsService[];
  'website.featuredVideos'?: WebsiteCmsVideo[];
  'website.faqs'?: WebsiteCmsFaq[];
  'website.about'?: WebsiteCmsAbout;
  'website.links'?: WebsiteCmsLinks;
};

export type WebsiteMediaPost = {
  id: string;
  title: string;
  kind: 'video' | 'story';
  body: string;
  url: string;
  image: string;
};

export type WebsiteMediaBranch = {
  id: string;
  name: string;
  description: string;
  logo: string;
  posts: WebsiteMediaPost[];
};

export function getWebsiteConfig() {
  return apiGet<WebsiteCmsConfig>('/engagement/website');
}
