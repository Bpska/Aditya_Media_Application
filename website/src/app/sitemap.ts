import type { MetadataRoute } from 'next';
import { apiGet } from '@/lib/api';

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://adityafoodsandmedia.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = ['', '/services', '/videos', '/shorts', '/blog', '/astrology', '/events', '/about', '/privacy', '/terms'];
  const base: MetadataRoute.Sitemap = routes.map((route) => ({
    url: `${BASE}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'hourly' : 'daily',
    priority: route === '' ? 1.0 : 0.8,
  }));
  const res = await apiGet<{ items: { slug: string; publishedAt: string | null }[] }>('/articles?limit=100&sort=latest');
  const posts: MetadataRoute.Sitemap = (res?.items ?? []).map((a) => ({
    url: `${BASE}/articles/${a.slug}`,
    lastModified: a.publishedAt ? new Date(a.publishedAt) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));
  return [...base, ...posts];
}
