import type { WebsiteCmsConfig, WebsiteMediaBranch } from './api';

const defaultBranches: WebsiteMediaBranch[] = [
  { id: 'samachar', name: 'Aditya Samachar', description: 'News, community stories and reporting from Odisha.', logo: '/brands/aditya-samachar.jpeg', posts: [] },
  {
    id: 'entertainment', name: 'Aditya Entertainment',
    description: 'Watch Odia performances, music and releases from Aditya Entertainment.',
    logo: '/brands/aditya-entertainment.jpeg',
    posts: [{
      id: 'mann-karuchhe-thei-thei', kind: 'video', title: 'Mann Karuchhe Thei Thei',
      body: 'A Sambalpuri song featuring Aseema Panda and Ruku Suna.',
      url: 'https://www.youtube.com/watch?v=D8XJkADd0Vk', image: '',
    }],
  },
];

export function mediaBranches(config: WebsiteCmsConfig | null) {
  const branches = config?.['website.mediaBranches'];
  return Array.isArray(branches) ? branches : defaultBranches;
}
