import type { MetadataRoute } from 'next';

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://adityafoodsandmedia.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/videos', '/shorts', '/astrology', '/events', '/about', '/privacy', '/terms'];
  return routes.map((route) => ({
    url: `${BASE}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'hourly' : 'daily',
    priority: route === '' ? 1.0 : 0.8,
  }));
}
