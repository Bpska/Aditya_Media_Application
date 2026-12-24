'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, FileText, MessageSquareWarning, Gift, Bell, Settings, LogOut,
  BarChart3, HelpCircle, Sun, MapPin, Clapperboard, Users, Lock, Unlock, HeartPulse, Trash2,
  Calendar, Tv, Flame, ShieldCheck, Shield, Sparkle, Scale, Image as ImageIcon,
  CreditCard, Wallet, ChevronDown, Globe, LayoutGrid, Video, BookOpen, Trophy, Link2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import InstallButton from './InstallButton';
import { can, type Area } from '@/lib/rbac';

type NavItem = { area: Area; href: string; label: string; icon: typeof Users };
type NavGroup = { label: string; items: NavItem[] };

const GROUPS: NavGroup[] = [
  {
    label: 'Website',
    items: [
      { area: 'website', href: '/website?tab=hero', label: 'Hero & Sections', icon: Globe },
      { area: 'website', href: '/website?tab=images', label: 'Page Images', icon: ImageIcon },
      { area: 'website', href: '/website?tab=achievements', label: 'Achievements', icon: Trophy },
      { area: 'website', href: '/website?tab=services', label: 'Services', icon: LayoutGrid },
      { area: 'articles', href: '/articles?kind=blog', label: 'Website Blogs', icon: FileText },
      { area: 'website', href: '/website?tab=videos', label: 'Media', icon: Video },
      { area: 'website', href: '/website?tab=links', label: 'Links & Nav', icon: Link2 },
      { area: 'website', href: '/website?tab=content', label: 'About & FAQs', icon: BookOpen },
    ],
  },
  {
    label: 'Content',
    items: [
      { area: 'opportunities', href: '/opportunities', label: 'Auditions', icon: Clapperboard },
      { area: 'articles', href: '/articles?kind=post', label: 'App Blogs & Posts', icon: FileText },
      { area: 'articles', href: '/recycle-bin', label: 'Recycle Bin', icon: Trash2 },
      { area: 'moderation', href: '/moderation', label: 'Moderation', icon: MessageSquareWarning },
    ],
  },
  {
    label: 'Community',
    items: [
      { area: 'villages', href: '/villages', label: 'Villages', icon: MapPin },
      { area: 'events', href: '/events', label: 'Our Events', icon: Calendar },
      { area: 'greetings', href: '/greetings', label: 'Greetings', icon: Sparkle },
      { area: 'astrology', href: '/astrology', label: 'Rasi & Panchang', icon: Sun },
      { area: 'health', href: '/health', label: 'Ama Sarira (Health)', icon: HeartPulse },
      { area: 'quizzes', href: '/quizzes', label: 'Quizzes', icon: HelpCircle },
      { area: 'rewards', href: '/rewards', label: 'Rewards', icon: Gift },
    ],
  },
  {
    label: 'Media',
    items: [
      { area: 'images', href: '/images', label: 'Image Library', icon: ImageIcon },
      { area: 'shorts', href: '/shorts', label: 'Community Videos', icon: Clapperboard },
      { area: 'notifications', href: '/notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    label: 'Application',
    items: [
      { area: 'streaks', href: '/streaks', label: 'Streaks', icon: Flame },
    ],
  },
  {
    label: 'Admin',
    items: [
      { area: 'staff', href: '/staff', label: 'Staff', icon: ShieldCheck },
      { area: 'users', href: '/users', label: 'Users', icon: Users },
      { area: 'subscriptions', href: '/subscriptions', label: 'Subscriptions', icon: CreditCard },
      { area: 'finance', href: '/finance', label: 'Finance', icon: Wallet },
      { area: 'legal', href: '/legal', label: 'Legal Pages', icon: Scale },
      { area: 'settings', href: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const LOCK_KEY = 'am_sidebar_locked';

export default function Sidebar({
  role,
  permissions,
}: {
  role: string;
  permissions?: string[] | null;
}) {
  const path = usePathname();
  const router = useRouter();
  const [locked, setLocked] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const group of GROUPS) {
      if (group.items.some((i) => path.startsWith(i.href.split('?')[0]))) {
        initial[group.label] = true;
      }
    }
    if (!Object.keys(initial).length) initial.Website = true;
    return initial;
  });

  function toggleGroup(label: string) {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  }

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCK_KEY);
      if (saved === 'false') setLocked(false);
    } catch {
      // Ignore storage access errors
    }
    function onToggleLock() {
      toggleLocked();
    }
    window.addEventListener('am:toggle-sidebar-lock', onToggleLock);
    return () => window.removeEventListener('am:toggle-sidebar-lock', onToggleLock);
  }, []);

  function toggleLocked() {
    setLocked((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LOCK_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }

  const expanded = locked || hovered;
  const collapsed = !expanded;

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  const visibleGroups = GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => can(role, i.area, permissions)),
  })).filter((g) => g.items.length > 0);

  const showOverview = can(role, 'overview', permissions);

  return (
    <aside
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`sticky top-0 flex h-screen shrink-0 flex-col overflow-y-auto border-r border-line bg-surface transition-[width] duration-200 ease-out ${collapsed ? 'w-16' : 'w-64'
        }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/brand-logo.png"
            alt="Aditya Media"
            className="h-9 w-9 shrink-0 rounded-full object-cover shadow-sm transition-transform duration-200 hover:scale-105"
          />
          {!collapsed && (
            <span className="truncate font-display text-base font-semibold tracking-wide text-ink">
              Aditya Media
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={toggleLocked}
          aria-label={locked ? 'Unlock sidebar (auto-hide on mouse leave)' : 'Lock sidebar open'}
          title={locked ? 'Locked open — click to auto-hide ( [ )' : 'Auto-hide — click to lock open ( [ )'}
          className={`grid h-7 w-7 shrink-0 place-items-center rounded-md transition-colors ${locked ? 'bg-amber-50 text-amber-text' : 'text-muted hover:bg-subtle hover:text-ink'
            }`}
        >
          {locked ? <Lock size={15} aria-hidden /> : <Unlock size={15} aria-hidden />}
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-4">
        {showOverview && (
          <NavLink
            item={{ area: 'overview', href: '/overview', label: 'Overview', icon: LayoutDashboard }}
            active={path.startsWith('/overview')}
            collapsed={collapsed}
          />
        )}
        {visibleGroups.map((group) => {
          const isOpen = !!openGroups[group.label] || group.items.some((i) => path.startsWith(i.href));
          return (
            <div key={group.label}>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  aria-expanded={isOpen}
                  className="mb-1 flex w-full items-center justify-between rounded-md px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-placeholder transition-colors hover:bg-subtle hover:text-ink"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-150 ${isOpen ? 'rotate-0' : '-rotate-90'}`}
                    aria-hidden
                  />
                </button>
              )}
              {(collapsed || isOpen) && (
                <div className={collapsed ? 'space-y-0.5' : 'ml-3 space-y-0.5 border-l border-line pl-2'}>
                  {group.items.map((item) => (
                    <NavLink key={item.href} item={item} active={path.startsWith(item.href)} collapsed={collapsed} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-line p-2">
        <button
          type="button"
          onClick={toggleLocked}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted transition-colors hover:bg-subtle hover:text-ink"
        >
          {locked ? <Lock size={17} aria-hidden /> : <Unlock size={17} aria-hidden />}
          {!collapsed && <span>{locked ? 'Locked (Auto-hide)' : 'Auto-hide (Lock)'}</span>}
        </button>
        <InstallButton />
        {!collapsed && <p className="px-3 pb-1 pt-2 text-xs capitalize text-placeholder">{role}</p>}
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-muted transition-colors hover:bg-subtle hover:text-ink"
        >
          <LogOut size={18} aria-hidden /> {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}

function NavLink({ item, active, collapsed }: { item: NavItem; active: boolean; collapsed: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      title={item.label}
      className={`group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-all duration-150 ${active
        ? 'bg-amber-50 text-amber-text'
        : 'text-muted hover:translate-x-0.5 hover:bg-subtle hover:text-ink'
        }`}
    >
      {active && <span className="absolute left-0 top-1 bottom-1 w-[3px] rounded-full bg-amber" aria-hidden />}
      <Icon size={18} className="shrink-0 transition-transform duration-150 group-hover:scale-105" aria-hidden />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}
