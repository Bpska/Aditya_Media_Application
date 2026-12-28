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

// In-flight GET deduplication + short TTL SWR cache to eliminate duplicate requests
const inFlightGets = new Map<string, Promise<unknown>>();
const shortResponseCache = new Map<string, { expiresAt: number; data: unknown }>();
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

async function fetchWithRetryAndDedup<T>(
  url: string,
  timeoutMs: number,
  ttlMs = 3_000,
): Promise<T | null> {
  const now = Date.now();
  const cached = shortResponseCache.get(url);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }
  const existing = inFlightGets.get(url);
  if (existing) return (await existing) as T | null;

  const task = (async (): Promise<T | null> => {
    const maxAttempts = 3;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await fetch(url, {
          next: { revalidate: 15 },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (res.ok) {
          const json = await res.json();
          const unwrapped = (json?.data ?? json) as T;
          shortResponseCache.set(url, { expiresAt: Date.now() + ttlMs, data: unwrapped });
          return unwrapped;
        }
        if (!RETRYABLE_STATUS.has(res.status) || attempt === maxAttempts - 1) {
          return null;
        }
      } catch {
        if (attempt === maxAttempts - 1) return null;
      }
      // Exponential backoff + jitter (200ms, 450ms...)
      const backoff = Math.min(1200, 200 * 2 ** attempt) + Math.floor(Math.random() * 80);
      await new Promise((r) => setTimeout(r, backoff));
    }
    return null;
  })();

  inFlightGets.set(url, task);
  try {
    return await task;
  } finally {
    inFlightGets.delete(url);
  }
}

export async function apiGet<T>(path: string): Promise<T | null> {
  return fetchWithRetryAndDedup<T>(`${SERVER_API}${path}`, 4000, 4000);
}

export async function clientGet<T>(path: string): Promise<T | null> {
  return fetchWithRetryAndDedup<T>(`${PUBLIC_API}${path}`, 8000, 5000);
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
