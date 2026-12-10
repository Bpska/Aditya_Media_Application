'use client';
import { useMemo, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

type Point = { date: string; count: number };

export default function SignupsChart({ data }: { data: Point[] }) {
  const [days, setDays] = useState<7 | 14 | 30>(30);
  const [kind, setKind] = useState<'area' | 'bar'>('area');

  const sliced = useMemo(() => data.slice(-days), [data, days]);
  const total = useMemo(() => sliced.reduce((s, d) => s + d.count, 0), [sliced]);
  const peak = useMemo(() => sliced.reduce((m, d) => Math.max(m, d.count), 0), [sliced]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">New signups per day</h2>
          <p className="text-xs text-muted">
            {total.toLocaleString('en-IN')} signups in last {days} days · Peak {peak}/day
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-line bg-page p-0.5 text-xs">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded px-2.5 py-1 font-medium transition-colors ${
                  days === d ? 'bg-white text-ink shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-md border border-line bg-page p-0.5 text-xs">
            {(['area', 'bar'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded px-2.5 py-1 font-medium capitalize transition-colors ${
                  kind === k ? 'bg-white text-ink shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="h-64" role="img" aria-label={`New signups per day, last ${days} days`}>
        <ResponsiveContainer width="100%" height="100%">
          {kind === 'area' ? (
            <AreaChart data={sliced} margin={{ left: -20, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="signupsAmberFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(d: string) => d.slice(5)}
                tick={{ fontSize: 11, fill: '#475569' }}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                labelFormatter={(label) => `Date: ${String(label)}`}
              />
              <Area
                type="monotone"
                dataKey="count"
                name="Signups"
                stroke="#F59E0B"
                fill="url(#signupsAmberFill)"
                strokeWidth={2.5}
                activeDot={{ r: 5, fill: '#D97706' }}
              />
            </AreaChart>
          ) : (
            <BarChart data={sliced} margin={{ left: -20, right: 8, top: 8 }}>
              <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(d: string) => d.slice(5)}
                tick={{ fontSize: 11, fill: '#475569' }}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                labelFormatter={(label) => `Date: ${String(label)}`}
              />
              <Bar dataKey="count" name="Signups" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
