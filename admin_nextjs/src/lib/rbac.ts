export type Role = 'user' | 'editor' | 'admin' | 'superadmin';
export type Area =
  | 'overview'
  | 'website'
  | 'images'
  | 'articles'
  | 'quizzes'
  | 'astrology'
  | 'villages'
  | 'events'
  | 'greetings'
  | 'health'
  | 'shorts'
  | 'opportunities'
  | 'users'
  | 'streaks'
  | 'staff'
  | 'insurance'
  | 'subscriptions'
  | 'finance'
  | 'legal'
  | 'moderation'
  | 'rewards'
  | 'notifications'
  | 'settings';

export type StaffFeatureItem = {
  area: Area;
  label: string;
  description: string;
};

export type StaffFeatureGroup = {
  group: string;
  items: StaffFeatureItem[];
};

export const STAFF_FEATURE_GROUPS: StaffFeatureGroup[] = [
  {
    group: 'Dashboard',
    items: [
      { area: 'overview', label: 'Overview & Analytics', description: 'Live KPIs, signup trends, top articles & leaderboard' },
    ],
  },
  {
    group: 'Website Management',
    items: [
      { area: 'website', label: 'Website CMS (Hero, Pages, Links & Logo)', description: 'Hero banners, page images, achievements, services, media, links, brand logo & FAQs' },
    ],
  },
  {
    group: 'Content & Casting',
    items: [
      { area: 'opportunities', label: 'Acting Auditions & Applications', description: 'Post auditions, search Serial Numbers, review & export applicants' },
      { area: 'articles', label: 'Articles, Website Blogs & Recycle Bin', description: 'Create/edit/publish news, blogs, categories & manage Recycle Bin' },
      { area: 'moderation', label: 'Moderation Queue', description: 'Review reported posts and hidden comments' },
    ],
  },
  {
    group: 'Community & Services',
    items: [
      { area: 'villages', label: 'Village Directory', description: 'Manage Odisha 30-district villages, PINs & user corrections' },
      { area: 'events', label: 'Our Events', description: 'Create & manage Jatra shows and customized community events' },
      { area: 'greetings', label: 'Greeting Card Studio', description: 'Manage festival greeting templates & banners' },
      { area: 'astrology', label: 'Rasi Phal & Panchang', description: 'Manage daily Odia/English/Hindi horoscope & sunrise/sunset timings' },
      { area: 'health', label: 'Ama Sarira (Health)', description: 'Body parts guides, health awareness & doctor consultancy content' },
      { area: 'quizzes', label: 'Quizzes, Categories & Schedule', description: 'Create quiz categories, schedule questions & 20-day Quiz Recycle Bin' },
      { area: 'rewards', label: 'Rewards & Redemptions', description: 'Manage Puraskara catalog & fulfill user reward claims' },
    ],
  },
  {
    group: 'Media & Alerts',
    items: [
      { area: 'images', label: 'Image Library', description: 'Upload, organize & delete shared images' },
      { area: 'shorts', label: 'Community Videos (Shorts & Long)', description: 'Upload, compress, manage & publish videos' },
      { area: 'notifications', label: 'Notifications & Broadcasts', description: 'Send push alerts to app users & notices to staff' },
    ],
  },
  {
    group: 'Application & Admin',
    items: [
      { area: 'streaks', label: 'Daily Streaks', description: 'Monitor daily check-in streaks & points activity' },
      { area: 'users', label: 'App Users', description: 'View, search & manage registered mobile app accounts' },
      { area: 'subscriptions', label: 'Subscriptions & Plus', description: 'Manage Plus plans & active member subscriptions' },
      { area: 'finance', label: 'Finance', description: 'View revenue, transactions & payout records' },
      { area: 'legal', label: 'Legal Pages', description: 'Edit Privacy Policy, Terms & Account Deletion pages' },
      { area: 'settings', label: 'App Control Center & Settings', description: 'Toggle mobile app departments, home sections, maintenance & points' },
      { area: 'staff', label: 'Staff Management', description: 'Add staff, assign roles & control per-feature access' },
    ],
  },
];

const CONTENT: Area[] = [
  'overview',
  'images',
  'articles',
  'quizzes',
  'astrology',
  'villages',
  'events',
  'greetings',
  'health',
  'shorts',
  'opportunities',
];
const MAP: Record<Role, Area[]> = {
  user: [],
  editor: CONTENT,
  admin: [
    ...CONTENT,
    'website',
    'users',
    'streaks',
    'subscriptions',
    'finance',
    'legal',
    'moderation',
    'rewards',
    'notifications',
  ],
  superadmin: [
    ...CONTENT,
    'website',
    'users',
    'streaks',
    'staff',
    'subscriptions',
    'finance',
    'legal',
    'moderation',
    'rewards',
    'notifications',
    'settings',
  ],
};
export const ALL_AREAS: Area[] = MAP.superadmin;

export const defaultAreasForRole = (role: string | undefined): Area[] =>
  role && role in MAP ? [...MAP[role as Role]] : [];

export const isStaff = (r?: string): r is Role => !!r && r !== 'user' && r in MAP;
export const can = (
  role: string | undefined,
  area: Area,
  customPermissions?: string[] | null,
) => {
  if (!role || !(role in MAP)) return false;
  if (role === 'superadmin') return true;
  if (Array.isArray(customPermissions)) {
    return customPermissions.includes(area);
  }
  return MAP[role as Role].includes(area);
};
export const areaOf = (pathname: string): Area | null => {
  const seg = pathname.split('/')[1] as Area;
  if (pathname === '/website' || pathname.startsWith('/website/')) return 'website';
  if (pathname === '/health' || pathname.startsWith('/health/')) return 'health';
  return ALL_AREAS.includes(seg) ? seg : null;
};
