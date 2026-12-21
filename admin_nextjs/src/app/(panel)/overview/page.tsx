import Link from 'next/link';
import { AlertCircle, Flame } from 'lucide-react';
import { PageHeader, Stat, Card, th, td, Empty } from '@/components/ui';
import SignupsChart from '@/components/SignupsChart';
import { EngagementBarChart, LanguagePieChart, StatusBarChart, TopArticlesBarChart, TopStreaksChart } from '@/components/DashboardCharts';
import RecentActivity from '@/components/RecentActivity';
import { serverGet } from '@/lib/session';

type Stats = {
  users: number; newToday: number; articles: number; published: number;
  comments: number; hiddenComments: number;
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

export default async function Overview() {
  const s = await serverGet<Stats>('/admin/stats');
  const signupsTotal = s.signups.reduce((a, b) => a + b.count, 0);
  const topStreaks = s.topStreaks ?? [];
  const articlesByLanguage = s.articlesByLanguage ?? [];
  const articlesByStatus = s.articlesByStatus ?? [];

  return (
    <>
      <PageHeader title="Overview" sub="Live numbers and analytics from the Aditya Media app" />

      <div className="grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 max-[600px]:grid-cols-1">
        <Stat
          label="App users"
          value={s.users.toLocaleString('en-IN')}
          trend={s.newToday > 0 ? { direction: 'up', label: `+${s.newToday} today` } : undefined}
        />
        <Stat label="Published articles" value={s.published} hint={`${s.articles} total · ${(s.totalShortViews ?? 0).toLocaleString('en-IN')} shorts views`} />
        <Stat
          label="Needs attention"
          value={s.needsAttention ?? s.hiddenComments}
          hint={`${s.pendingCorrections ?? 0} village corrections · ${s.hiddenComments} hidden comments`}
          trend={(s.needsAttention ?? s.hiddenComments) > 0 ? { direction: 'down', label: 'review queues' } : undefined}
        />
        <Stat
          label="Signups, 30 days"
          value={signupsTotal}
          hint={`${s.todayQuizAttempts ?? 0} quiz answers today`}
        />
      </div>

      {(s.needsAttention ?? s.hiddenComments) > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber/40 bg-amber-50/70 px-4 py-3 text-sm">
          <span className="flex items-center gap-2 font-medium text-amber-text">
            <AlertCircle className="h-4 w-4 text-amber" />
            {s.pendingCorrections ?? 0} pending village corrections and {s.hiddenComments} hidden comments need review.
          </span>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link href="/villages" className="text-amber-text hover:underline">Open Villages queue →</Link>
            <Link href="/moderation" className="text-amber-text hover:underline">Open Moderation queue →</Link>
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-3 gap-4 max-[1100px]:grid-cols-1">
        <Card className="col-span-2 p-5 max-[1100px]:col-span-1">
          <SignupsChart data={s.signups} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">Articles by language</h2>
          <LanguagePieChart data={articlesByLanguage} />
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-4 max-[1100px]:grid-cols-1">
        <Card className="col-span-2 p-5 max-[1100px]:col-span-1">
          <h2 className="mb-3 text-sm font-semibold text-ink">Top read articles (views)</h2>
          <TopArticlesBarChart data={s.topArticles} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">Content status</h2>
          <StatusBarChart data={articlesByStatus} />
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 max-[1100px]:grid-cols-1">
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">Platform engagement breakdown</h2>
          <EngagementBarChart
            metrics={[
              { label: 'Users', count: s.users },
              { label: 'Published', count: s.published },
              { label: 'Short Views', count: s.totalShortViews ?? 0 },
              { label: 'Quiz Today', count: s.todayQuizAttempts ?? 0 },
            ]}
          />
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">Top user points</h2>
          <TopStreaksChart data={topStreaks} />
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-4 max-[1100px]:grid-cols-1">
        <Card className="col-span-2 max-[1100px]:col-span-1">
          <h2 className="px-5 pt-5 text-sm font-semibold text-ink">Recent activity</h2>
          <div className="mt-2">
            <RecentActivity items={s.recentActivity} />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Flame className="h-4 w-4 text-amber" /> User streaks
            </h2>
            <Link href="/streaks" className="text-xs font-medium text-amber-text hover:underline">
              View all
            </Link>
          </div>
          {topStreaks.length === 0 ? (
            <Empty text="No active streaks yet." />
          ) : (
            <table className="mt-2 w-full">
              <thead>
                <tr>
                  <th className={th}>User</th>
                  <th className={`${th} text-right`}>Streak</th>
                </tr>
              </thead>
              <tbody>
                {topStreaks.map((u) => (
                  <tr key={u.id} className="border-t border-line">
                    <td className={td}>
                      <div className="max-w-[160px] truncate font-medium text-ink">{u.name ?? u.phone}</div>
                    </td>
                    <td className={`${td} text-right`}>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-amber-text">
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
    </>
  );
}
