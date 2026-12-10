export type Role = 'user' | 'editor' | 'admin' | 'superadmin';
export type Area =
  | 'overview' | 'images' | 'articles' | 'polls' | 'quizzes' | 'astrology' | 'villages' | 'events' | 'greetings' | 'troupes' | 'shorts' | 'opportunities'
  | 'users' | 'streaks' | 'staff' | 'insurance' | 'subscriptions' | 'finance' | 'legal' | 'moderation' | 'rewards' | 'notifications' | 'settings';

const CONTENT: Area[] = ['overview', 'images', 'articles', 'polls', 'quizzes', 'astrology', 'villages', 'events', 'greetings', 'troupes', 'shorts', 'opportunities'];
const MAP: Record<Role, Area[]> = {
  user: [],
  editor: CONTENT,
  admin: [...CONTENT, 'users', 'streaks', 'insurance', 'subscriptions', 'finance', 'legal', 'moderation', 'rewards', 'notifications'],
  superadmin: [...CONTENT, 'users', 'streaks', 'staff', 'insurance', 'subscriptions', 'finance', 'legal', 'moderation', 'rewards', 'notifications', 'settings'],
};
const ALL = MAP.superadmin;

export const isStaff = (r?: string): r is Role => !!r && r !== 'user' && r in MAP;
export const can = (role: string | undefined, area: Area) =>
  !!role && role in MAP && MAP[role as Role].includes(area);
export const areaOf = (pathname: string): Area | null => {
  const seg = pathname.split('/')[1] as Area;
  return ALL.includes(seg) ? seg : null;
};
