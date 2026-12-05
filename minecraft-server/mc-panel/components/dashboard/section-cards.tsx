'use client';

import { Minus, TrendingDown, TrendingUp } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  formatBytes,
  formatUptime,
  type Metrics,
  type MetricsHistoryPoint,
  type ServerStatus,
} from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PlayerAvatar } from '@/components/server/player-avatar';

const timeFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
const dayTimeFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });

/** "14:38" for today-ish starts, "Fri 14:38" once it has run for most of a day. */
function startedAt(uptimeSeconds: number): string {
  const start = new Date(Date.now() - uptimeSeconds * 1000);
  return (uptimeSeconds > 20 * 3600 ? dayTimeFmt : timeFmt).format(start);
}

function SectionCard({
  label,
  value,
  badge,
  primary,
  secondary,
  loading,
  style,
}: {
  label: string;
  value: React.ReactNode;
  badge?: React.ReactNode;
  primary: React.ReactNode;
  secondary: React.ReactNode;
  loading?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <Card
      style={style}
      className="flex flex-col justify-between bg-gradient-to-t from-primary/[0.04] to-card animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-both duration-500"
    >
      <CardHeader className="relative space-y-1 p-5 pb-3">
        <CardDescription>{label}</CardDescription>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <CardTitle className="text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
            {value}
          </CardTitle>
        )}
        {badge && !loading && <div className="absolute right-4 top-4">{badge}</div>}
      </CardHeader>
      <CardFooter className="flex-col items-start gap-1 p-5 pt-0 text-sm">
        {loading ? (
          <Skeleton className="h-4 w-40" />
        ) : (
          <>
            <div className="flex min-h-5 items-center gap-2 font-medium">{primary}</div>
            <div className="text-muted-foreground">{secondary}</div>
          </>
        )}
      </CardFooter>
    </Card>
  );
}

function TrendBadge({ delta }: { delta: number | null }) {
  if (delta === null) return null;
  const steady = Math.abs(delta) < 2;
  const Icon = steady ? Minus : delta > 0 ? TrendingUp : TrendingDown;
  return (
    <Badge variant="outline" className="gap-1 rounded-lg font-medium text-muted-foreground">
      <Icon className="size-3" />
      {steady ? 'Steady' : `${delta > 0 ? '+' : ''}${delta.toFixed(0)}%`}
    </Badge>
  );
}

export function SectionCards({
  status,
  metrics,
  history,
  playerNames,
}: {
  status: ServerStatus | null;
  metrics: Metrics | null;
  history: MetricsHistoryPoint[] | null;
  playerNames: string[] | null;
}) {
  const online = status?.online === true;
  const java = metrics?.java ?? null;
  const points = history ?? [];
  const last = points.at(-1);

  // Trend against the newest per-minute sample (at most ~60 s old).
  const cpuDelta = metrics && last ? metrics.cpuPercent - last.cpu : null;
  const hourAgo = Date.now() / 1000 - 3600;
  const lastHour = points.filter((p) => p.t >= hourAgo);
  const cpuAvg = lastHour.length
    ? lastHour.reduce((sum, p) => sum + p.cpu, 0) / lastHour.length
    : null;
  const peak = points.reduce<number | null>(
    (max, p) => (p.players == null ? max : Math.max(max ?? 0, p.players)),
    null
  );

  const names = playerNames ?? [];
  const delay = (i: number) => ({ animationDelay: `${i * 60}ms` });

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <SectionCard
        style={delay(0)}
        label="Server"
        loading={status === null}
        value={
          <span className="flex items-center gap-2.5">
            <span
              className={cn(
                'size-2.5 rounded-full',
                online ? 'bg-success shadow-[0_0_10px_hsl(var(--success)/0.7)]' : 'bg-destructive'
              )}
            />
            {online ? 'Online' : 'Offline'}
          </span>
        }
        badge={
          <Badge variant="outline" className="rounded-lg font-medium text-muted-foreground">
            {online && java ? `Up ${formatUptime(java.uptimeSeconds)}` : 'Stopped'}
          </Badge>
        }
        primary={
          online
            ? java
              ? `Up since ${startedAt(java.uptimeSeconds)}`
              : 'Booting…'
            : 'Start it with the button above'
        }
        secondary={online ? 'Players can join now' : 'Nobody can join until it starts'}
      />

      <SectionCard
        style={delay(1)}
        label="Players online"
        loading={status === null}
        value={
          online && status?.players ? (
            <>
              {status.players.online}
              <span className="text-lg font-normal text-muted-foreground sm:text-xl">
                {' '}
                / {status.players.max}
              </span>
            </>
          ) : (
            '—'
          )
        }
        badge={
          peak !== null ? (
            <Badge variant="outline" className="rounded-lg font-medium text-muted-foreground">
              Peak {peak} · 24h
            </Badge>
          ) : undefined
        }
        primary={
          !online ? (
            <span className="font-normal text-muted-foreground">Server offline</span>
          ) : names.length ? (
            <span className="flex -space-x-1.5">
              {names.slice(0, 6).map((name) => (
                <PlayerAvatar key={name} name={name} className="size-6 ring-2 ring-card" />
              ))}
              {names.length > 6 && (
                <span className="flex size-6 items-center justify-center rounded-md bg-muted text-[10px] ring-2 ring-card">
                  +{names.length - 6}
                </span>
              )}
            </span>
          ) : (
            <span className="font-normal text-muted-foreground">Nobody online right now</span>
          )
        }
        secondary={
          online && names.length
            ? names.length === 1
              ? `${names[0]} is playing`
              : `${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}`
            : 'Stops by itself when nobody plays'
        }
      />

      <SectionCard
        style={delay(2)}
        label="CPU · host"
        loading={metrics === null}
        value={metrics ? `${metrics.cpuPercent.toFixed(0)}%` : '—'}
        badge={<TrendBadge delta={cpuDelta} />}
        primary={
          cpuDelta === null
            ? 'Live usage'
            : Math.abs(cpuDelta) < 2
              ? 'Steady over the last minute'
              : cpuDelta > 0
                ? 'Higher than a minute ago'
                : 'Lower than a minute ago'
        }
        secondary={
          cpuAvg !== null ? `Averaging ${cpuAvg.toFixed(0)}% over the last hour` : 'Whole host machine, all cores'
        }
      />

      <SectionCard
        style={delay(3)}
        label="Memory"
        loading={metrics === null}
        value={metrics ? formatBytes(metrics.memory.usedBytes) : '—'}
        badge={
          metrics ? (
            <Badge variant="outline" className="rounded-lg font-medium tabular-nums text-muted-foreground">
              {metrics.memory.percent.toFixed(0)}%
            </Badge>
          ) : undefined
        }
        primary={metrics ? `of ${formatBytes(metrics.memory.totalBytes)} total` : ' '}
        secondary={java ? `Minecraft holds ${formatBytes(java.rssBytes)}` : 'Minecraft not running'}
      />
    </div>
  );
}
