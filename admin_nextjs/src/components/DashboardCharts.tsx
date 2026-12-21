'use client';
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

const LANG_COLORS = ['#F59E0B', '#0F172A', '#059669', '#64748B'];
const STATUS_COLORS: Record<string, string> = {
  published: '#059669',
  draft: '#94A3B8',
  scheduled: '#F59E0B',
  archived: '#475569',
};

export function LanguagePieChart({ data }: { data: { language: string; count: number }[] }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  if (total === 0) {
    return <p className="py-12 text-center text-sm text-muted">No articles yet.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="h-48" role="img" aria-label="Articles by language">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="language"
              innerRadius={48}
              outerRadius={76}
              paddingAngle={3}
            >
              {data.map((entry, idx) => (
                <Cell key={entry.language} fill={LANG_COLORS[idx % LANG_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
        {data.map((d, idx) => (
          <div key={d.language}>
            <div className="flex items-center justify-center gap-1.5 text-xs text-muted">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: LANG_COLORS[idx % LANG_COLORS.length] }}
              />
              {d.language}
            </div>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-ink">{d.count}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TopArticlesBarChart({
  data,
}: {
  data: { id: string; title: string; viewCount: number }[];
}) {
  if (data.length === 0) {
    return <p className="py-12 text-center text-sm text-muted">No published articles yet.</p>;
  }

  const chartData = data.map((a) => ({
    name: a.title.length > 26 ? `${a.title.slice(0, 26)}…` : a.title,
    fullTitle: a.title,
    views: a.viewCount,
  }));

  return (
    <div className="h-56" role="img" aria-label="Top read articles by views">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            width={150}
            tick={{ fontSize: 11, fill: '#0F172A' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
          <Bar dataKey="views" name="Views" fill="#F59E0B" radius={[0, 4, 4, 0]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusBarChart({ data }: { data: { status: string; count: number }[] }) {
  if (data.length === 0) {
    return <p className="py-12 text-center text-sm text-muted">No status data yet.</p>;
  }

  const chartData = data.map((d) => ({
    status: d.status.charAt(0).toUpperCase() + d.status.slice(1),
    rawStatus: d.status,
    count: d.count,
  }));

  return (
    <div className="h-56" role="img" aria-label="Articles by publishing status">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ left: -20, right: 8, top: 8 }}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
          <Bar dataKey="count" name="Articles" radius={[4, 4, 0, 0]} maxBarSize={36}>
            {chartData.map((entry) => (
              <Cell key={entry.rawStatus} fill={STATUS_COLORS[entry.rawStatus] ?? '#64748B'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const ENGAGEMENT_COLORS = ['#002970', '#00BAF2', '#059669', '#F59E0B', '#6366F1'];

export function EngagementBarChart({
  metrics,
}: {
  metrics: { label: string; count: number }[];
}) {
  return (
    <div className="h-56" role="img" aria-label="Platform engagement overview">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={metrics} margin={{ left: -12, right: 8, top: 8 }}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
          <Bar dataKey="count" name="Total" radius={[6, 6, 0, 0]} maxBarSize={42}>
            {metrics.map((m, idx) => (
              <Cell key={m.label} fill={ENGAGEMENT_COLORS[idx % ENGAGEMENT_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopStreaksChart({
  data,
}: {
  data: { id: string; name: string | null; phone: string; streakCount: number; points: number }[];
}) {
  if (data.length === 0) {
    return <p className="py-12 text-center text-sm text-muted">No active user streaks yet.</p>;
  }

  const chartData = data.slice(0, 6).map((u) => ({
    user: (u.name ?? u.phone).slice(0, 14),
    points: u.points,
    streak: u.streakCount,
  }));

  return (
    <div className="h-56" role="img" aria-label="Top user points and streaks">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ left: -12, right: 8, top: 8 }}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="user" tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
          <Bar dataKey="points" name="Points" fill="#00BAF2" radius={[6, 6, 0, 0]} maxBarSize={32} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
