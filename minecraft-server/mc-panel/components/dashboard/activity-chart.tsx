'use client';

import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { cn } from '@/lib/utils';
import type { MetricsHistoryPoint } from '@/lib/types';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';

type MetricKey = 'players' | 'cpu' | 'mem';

const CONFIG: ChartConfig = {
  players: { label: 'Players', color: 'hsl(var(--chart-1))' },
  cpu: { label: 'CPU', color: 'hsl(var(--chart-2))' },
  mem: { label: 'Memory', color: 'hsl(var(--chart-3))' },
};

const DESCRIPTION: Record<MetricKey, string> = {
  players: 'Players online',
  // /proc/stat is not virtualised in this LXC container, so this is the host.
  cpu: 'CPU usage of the whole host machine',
  mem: 'Memory usage of the server container',
};

const RANGES = [
  { key: '1h', hours: 1 },
  { key: '6h', hours: 6 },
  { key: '24h', hours: 24 },
] as const;

const timeFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border bg-background/60 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-7 rounded-md px-2.5 text-xs font-medium transition-colors',
            value === o.value
              ? 'bg-secondary text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ActivityChart({
  points,
  loading,
}: {
  points: MetricsHistoryPoint[] | null;
  loading: boolean;
}) {
  const [metric, setMetric] = useState<MetricKey>('players');
  const [range, setRange] = useState<(typeof RANGES)[number]['key']>('24h');

  const { data, first, hasGaps, maxPlayers } = useMemo(() => {
    const hours = RANGES.find((r) => r.key === range)!.hours;
    const cutoff = Date.now() / 1000 - hours * 3600;
    const slice = (points ?? []).filter((p) => p.t >= cutoff);
    const rows = slice.map((p) => ({
      t: p.t * 1000,
      players: p.online ? p.players : null, // gap while the server is down
      cpu: p.cpu,
      mem: p.mem,
    }));
    return {
      data: rows,
      first: slice[0]?.t ?? null,
      hasGaps: rows.some((r) => r.players === null),
      maxPlayers: rows.reduce((m, r) => Math.max(m, r.players ?? 0), 0),
    };
  }, [points, range]);

  const isPercent = metric !== 'players';
  // Even, whole-number player scale with three ticks: 0 · half · top.
  const playersTop = Math.max(4, Math.ceil((maxPlayers + 1) / 2) * 2);
  const enough = data.length >= 2;
  const rangeHours = RANGES.find((r) => r.key === range)!.hours;
  const shorterThanRange = first !== null && Date.now() / 1000 - first < rangeHours * 3600 - 120;

  return (
    <Card className="animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-both duration-500 [animation-delay:240ms]">
      <CardHeader className="flex flex-col gap-3 space-y-0 p-5 pb-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base">Activity</CardTitle>
          <CardDescription>
            {DESCRIPTION[metric]}
            {shorterThanRange && first !== null
              ? ` · since ${timeFmt.format(new Date(first * 1000))}`
              : ` · last ${range === '24h' ? '24 hours' : range === '6h' ? '6 hours' : 'hour'}`}
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Metric"
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'players', label: 'Players' },
              { value: 'cpu', label: 'CPU' },
              { value: 'mem', label: 'Memory' },
            ]}
          />
          <Segmented
            label="Time range"
            value={range}
            onChange={setRange}
            options={RANGES.map((r) => ({ value: r.key, label: r.key }))}
          />
        </div>
      </CardHeader>

      <div className="px-2 pb-4 pt-2 sm:px-5">
        {loading ? (
          <Skeleton className="h-[240px] w-full" />
        ) : !enough ? (
          <div className="flex h-[240px] flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-center">
            <div className="text-sm font-medium">Collecting data…</div>
            <div className="max-w-xs text-xs text-muted-foreground">
              The panel records a sample every minute. The chart fills in as it runs.
            </div>
          </div>
        ) : (
          <>
            <ChartContainer config={CONFIG} className="aspect-auto h-[240px] w-full">
              <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                <defs>
                  {(['players', 'cpu', 'mem'] as const).map((key) => (
                    <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.45} />
                      <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0.02} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="t"
                  type="number"
                  scale="time"
                  domain={['dataMin', 'dataMax']}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={40}
                  tickFormatter={(t: number) => timeFmt.format(new Date(t))}
                />
                <YAxis
                  width={36}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  domain={isPercent ? [0, 100] : [0, playersTop]}
                  ticks={isPercent ? [0, 25, 50, 75, 100] : [0, playersTop / 2, playersTop]}
                  tickFormatter={(v: number) => (isPercent ? `${v}%` : String(v))}
                />
                <ChartTooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={
                    <ChartTooltipContent
                      labelFormatter={(t) => timeFmt.format(new Date(Number(t)))}
                      valueFormatter={(v) => (isPercent ? `${v.toFixed(1)}%` : String(v))}
                    />
                  }
                />
                <Area
                  key={metric}
                  dataKey={metric}
                  type={metric === 'players' ? 'stepAfter' : 'monotone'}
                  stroke={`var(--color-${metric})`}
                  strokeWidth={2}
                  fill={`url(#fill-${metric})`}
                  connectNulls={false}
                  isAnimationActive={false}
                  dot={false}
                  activeDot={{ r: 3.5, strokeWidth: 0 }}
                />
              </AreaChart>
            </ChartContainer>
            {metric === 'players' && hasGaps && (
              <p className="px-3 pt-2 text-xs text-muted-foreground sm:px-0">
                Gaps are times the server was offline.
              </p>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
