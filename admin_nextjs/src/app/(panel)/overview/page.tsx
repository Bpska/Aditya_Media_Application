import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  FilePlus2,
  FileText,
  Flame,
  Globe,
  ShieldAlert,
  Smartphone,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Card, th, td, Empty } from '@/components/ui';
import SignupsChart from '@/components/SignupsChart';
import {
  LanguagePieChart,
  StatusBarChart,
  TopArticlesBarChart,
} from '@/components/DashboardCharts';
import RecentActivity from '@/components/RecentActivity';
import { serverGet } from '@/lib/session';

type Stats = {
  users: number;
  newToday: number;
  articles: number;
  published: number;
  comments: number;
  hiddenComments: number;
  topArticles: { id: string; title: string; viewCount: number; language: string }[];
  signups: { date: string; count: number }[];
  recentActivity: { id: string; actor: string; action: string; entity: string; createdAt: string }[];
  topStreaks?: { id: string; name: string | null; phone: string; streakCount: number; points: number }[];
  articlesByLanguage?: { language: string; count: number }[];
  articlesByStatus?: { status: string; count: number }[];
  totalShortViews?: number;
  todayPollVotes?: number;
  todayQuizAttempts?: number;
  pendingCorrections?: number;
  needsAttention?: number;
};

function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold tracking-tight text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export default async function Overview() {
  const s = await serverGet<Stats>('/admin/stats');
  const signupsTotal = s.signups.reduce((a, b) => a + b.count, 0);
  const topStreaks = s.topStreaks ?? [];
  const articlesByLanguage = s.articlesByLanguage ?? [];
  const articlesByStatus = s.articlesByStatus ?? [];
  const attentionCount = s.needsAttention ?? s.hiddenComments;
  const publishRate = s.articles > 0 ? Math.round((s.published / s.articles) * 100) : 0;

  const todayStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

  const kpis = [
    {
      label: 'Total App Users',
      value: s.users.toLocaleString('en-IN'),
      meta: s.newToday > 0 ? `+${s.newToday.toLocaleString('en-IN')} joined today` : 'Active registered audience',
      badge: s.newToday > 0 ? `+${s.newToday}` : null,
      badgeTone: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
      icon: Users,
      iconTone: 'bg-blue-50 text-[#002970] ring-blue-200/60',
      href: '/users',
    },
    {
      label: 'Published Content',
      value: s.published.toLocaleString('en-IN'),
      meta: `${s.articles.toLocaleString('en-IN')} total · ${(s.totalShortViews ?? 0).toLocaleString('en-IN')} video views`,
      badge: `${publishRate}% live`,
      badgeTone: 'bg-sky-50 text-sky-700 ring-sky-200/70',
      icon: FileText,
      iconTone: 'bg-indigo-50 text-indigo-700 ring-indigo-200/60',
      href: '/articles',
    },
    {
      label: '30-Day Signups',
      value: signupsTotal.toLocaleString('en-IN'),
      meta: `${(s.todayQuizAttempts ?? 0).toLocaleString('en-IN')} quiz answers · ${(s.todayPollVotes ?? 0).toLocaleString('en-IN')} poll votes today`,
      badge: '30d',
      badgeTone: 'bg-amber-50 text-amber-800 ring-amber-200/70',
      icon: TrendingUp,
      iconTone: 'bg-amber-50 text-amber-700 ring-amber-200/60',
      href: '/quizzes',
    },
    {
      label: 'Review Queue',
      value: attentionCount.toLocaleString('en-IN'),
      meta: `${s.pendingCorrections ?? 0} village edits · ${s.hiddenComments} hidden comments`,
      badge: attentionCount > 0 ? 'Action needed' : 'All clear',
      badgeTone:
        attentionCount > 0
          ? 'bg-red-50 text-red-700 ring-red-200/70'
          : 'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
      icon: ShieldAlert,
      iconTone:
        attentionCount > 0
          ? 'bg-red-50 text-red-600 ring-red-200/60'
          : 'bg-emerald-50 text-emerald-700 ring-emerald-200/60',
      href: '/moderation',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-[#001A4D] via-[#002970] to-[#004A99] p-6 text-white shadow-sm">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-100">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Live Operations · {todayStr}
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-white">
              Aditya Media Command Center
            </h1>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-sky-100/85 sm:text-sm">
              Real-time overview of app growth, editorial publishing, community engagement, and moderation queues.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/articles/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#002970] shadow-xs transition hover:bg-sky-50"
            >
              <FilePlus2 className="h-3.5 w-3.5" /> New Article
            </Link>
            <Link
              href="/website"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Globe className="h-3.5 w-3.5" /> Website CMS
            </Link>
            <Link
              href="/settings"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Smartphone className="h-3.5 w-3.5" /> App Control
            </Link>
            <Link
              href="/notifications"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Bell className="h-3.5 w-3.5" /> Broadcast
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 max-[600px]:grid-cols-1">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              href={kpi.href}
              className="group rounded-xl border border-line bg-surface p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-amber/60 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${kpi.iconTone}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                {kpi.badge && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${kpi.badgeTone}`}
                  >
                    {kpi.badge}
                  </span>
                )}
              </div>
              <div className="mt-4">
                <p className="text-xs font-medium text-muted">{kpi.label}</p>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <p className="text-2xl font-bold tracking-tight tabular-nums text-ink">
                    {kpi.value}
                  </p>
                  <ArrowUpRight className="h-4 w-4 text-muted opacity-0 transition group-hover:opacity-100" />
                </div>
                <p className="mt-1.5 truncate text-[11px] text-muted">{kpi.meta}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Attention Alert Banner */}
      {attentionCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber/35 bg-amber-50/75 px-4 py-3 text-sm shadow-xs">
          <span className="flex items-center gap-2.5 font-medium text-amber-text">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-amber/15">
              <AlertCircle className="h-4 w-4 text-amber" />
            </span>
            <span>
              <strong>{s.pendingCorrections ?? 0}</strong> pending village corrections and{' '}
              <strong>{s.hiddenComments}</strong> hidden comments require review.
            </span>
          </span>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <Link
              href="/villages"
              className="inline-flex items-center gap-1 rounded-lg border border-amber/30 bg-surface px-3 py-1.5 text-amber-text transition hover:bg-amber-50"
            >
              Villages Queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/moderation"
              className="inline-flex items-center gap-1 rounded-lg bg-[#002970] px-3 py-1.5 text-white transition hover:bg-[#001F57]"
            >
              Moderation Queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Row 1: Audience Growth + Language Mix */}
      <div className="grid grid-cols-3 gap-4 max-[1100px]:grid-cols-1">
        <Card className="col-span-2 p-5 max-[1100px]:col-span-1">
          <SignupsChart data={s.signups} />
        </Card>
        <Card className="p-5">
          <SectionHeader
            title="Articles by Language"
            subtitle="Distribution across Odia, English & Hindi"
          />
          <LanguagePieChart data={articlesByLanguage} />
        </Card>
      </div>

      {/* Row 2: Top Articles + Content Status */}
      <div className="grid grid-cols-3 gap-4 max-[1100px]:grid-cols-1">
        <Card className="col-span-2 p-5 max-[1100px]:col-span-1">
          <SectionHeader
            title="Top Read Articles"
            subtitle="Highest performing stories by cumulative views"
            action={
              <Link
                href="/articles"
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-text hover:underline"
              >
                All articles <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <TopArticlesBarChart data={s.topArticles} />
        </Card>
        <Card className="p-5">
          <SectionHeader
            title="Editorial Pipeline"
            subtitle="Published, draft, scheduled & archived"
          />
          <StatusBarChart data={articlesByStatus} />
        </Card>
      </div>

      {/* Row 4: Recent Activity + User Streaks Leaderboard */}
      <div className="grid grid-cols-3 gap-4 max-[1100px]:grid-cols-1">
        <Card className="col-span-2 overflow-hidden max-[1100px]:col-span-1">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Recent Activity</h2>
              <p className="mt-0.5 text-xs text-muted">Latest editorial &amp; admin operations</p>
            </div>
            <Link
              href="/settings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-text hover:underline"
            >
              Audit log <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="pt-1">
            <RecentActivity items={s.recentActivity} />
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Flame className="h-4 w-4 text-amber" /> Streak Leaderboard
              </h2>
              <p className="mt-0.5 text-xs text-muted">Most consistent daily users</p>
            </div>
            <Link
              href="/streaks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-text hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {topStreaks.length === 0 ? (
            <Empty text="No active streaks yet." />
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th className={th}>User</th>
                  <th className={`${th} text-right`}>Points</th>
                  <th className={`${th} text-right`}>Streak</th>
                </tr>
              </thead>
              <tbody>
                {topStreaks.map((u, idx) => (
                  <tr key={u.id} className="border-t border-line transition-colors hover:bg-subtle/40">
                    <td className={td}>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                            idx === 0
                              ? 'bg-amber-100 text-amber-800'
                              : idx === 1
                                ? 'bg-slate-200 text-slate-700'
                                : idx === 2
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-subtle text-muted'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="max-w-[130px] truncate font-medium text-ink">
                            {u.name ?? u.phone}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={`${td} text-right text-xs font-medium tabular-nums text-muted`}>
                      {u.points.toLocaleString('en-IN')}
                    </td>
                    <td className={`${td} text-right`}>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-amber-text">
                        {u.streakCount}d
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
