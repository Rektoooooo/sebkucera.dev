'use client';

import Link from 'next/link';
import { ArrowRight, LogIn, LogOut, Users } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  formatBytes,
  parseServerTime,
  timeAgo,
  type Backup,
  type Metrics,
  type ScheduleConfig,
  type SessionEvent,
} from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PlayerAvatar } from '@/components/server/player-avatar';

function PanelCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 p-5 pb-3">
        <div className="space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <div className="px-5 pb-5">{children}</div>
    </Card>
  );
}

function EmptyState({ icon: Icon, title, hint }: { icon: typeof Users; title: string; hint?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center">
      <div className="flex size-9 items-center justify-center rounded-full bg-muted">
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <div className="text-sm font-medium">{title}</div>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function OnlinePlayers({
  names,
  ops,
  serverOnline,
  address,
  loading,
}: {
  names: string[];
  ops: string[];
  serverOnline: boolean;
  address?: string;
  loading: boolean;
}) {
  const opSet = new Set(ops.map((n) => n.toLowerCase()));

  return (
    <PanelCard
      title="Online now"
      action={
        serverOnline && names.length > 0 ? (
          <Badge variant="success" className="rounded-lg tabular-nums">
            {names.length}
          </Badge>
        ) : undefined
      }
    >
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-2/3" />
        </div>
      ) : !serverOnline ? (
        <EmptyState icon={Users} title="Server is offline" hint="Players show up here once it's running." />
      ) : names.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nobody online"
          hint={
            address ? (
              <>
                Friends can join at <span className="font-mono text-foreground/80">{address}</span>
              </>
            ) : undefined
          }
        />
      ) : (
        <ul className="-mx-2 space-y-0.5">
          {names.map((name) => (
            <li key={name} className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted/50">
              <PlayerAvatar name={name} className="size-8" />
              <span className="truncate text-sm font-medium">{name}</span>
              {opSet.has(name.toLowerCase()) && (
                <Badge variant="outline" className="ml-auto rounded-md px-1.5 text-[10px] text-muted-foreground">
                  OP
                </Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </PanelCard>
  );
}

export function RecentActivity({ events, loading }: { events: SessionEvent[]; loading: boolean }) {
  // Newest first, whatever order the API returns (it currently sends newest first).
  const recent = [...events].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  const now = Date.now();

  return (
    <PanelCard
      title="Recent activity"
      description="Joins and leaves, last 24 hours"
      action={
        <Link
          href="/players"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          All <ArrowRight className="size-3" />
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-4/5" />
          <Skeleton className="h-6 w-3/5" />
        </div>
      ) : recent.length === 0 ? (
        <EmptyState icon={LogIn} title="Quiet day" hint="No joins or leaves in the last 24 hours." />
      ) : (
        <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-px before:bg-border">
          {recent.map((e, i) => {
            const joined = e.action === 'joined';
            return (
              <li key={`${e.at}-${e.name}-${i}`} className="relative flex items-center gap-3 text-sm">
                <span
                  className={cn(
                    'relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border bg-card',
                    joined ? 'text-success' : 'text-muted-foreground'
                  )}
                >
                  {joined ? <LogIn className="size-3" /> : <LogOut className="size-3" />}
                </span>
                <PlayerAvatar name={e.name} className="size-5 rounded" />
                <span className="min-w-0 truncate">
                  <span className="font-medium">{e.name}</span>{' '}
                  <span className="text-muted-foreground">{joined ? 'joined' : 'left'}</span>
                </span>
                <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground">
                  {timeAgo(parseServerTime(e.at), now)}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </PanelCard>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium tabular-nums">{children}</span>
    </div>
  );
}

export function StorageBackups({
  metrics,
  schedule,
  backups,
  loading,
}: {
  metrics: Metrics | null;
  schedule: ScheduleConfig | null;
  backups: Backup[] | null;
  loading: boolean;
}) {
  const disk = metrics?.disk;
  const lastOk = schedule?.lastRunResult?.startsWith('ok');
  const total = (backups ?? []).reduce((sum, b) => sum + b.sizeBytes, 0);
  const diskTone =
    disk && disk.percent >= 90 ? 'bg-destructive' : disk && disk.percent >= 80 ? 'bg-warning' : 'bg-chart-2';

  return (
    <PanelCard
      title="Storage & backups"
      action={
        <Link
          href="/backups"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Manage <ArrowRight className="size-3" />
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-4/5" />
        </div>
      ) : (
        <div>
          {disk && (
            <div className="space-y-2 pb-2">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">Disk</span>
                <span className="font-medium tabular-nums">
                  {formatBytes(disk.usedBytes)}{' '}
                  <span className="font-normal text-muted-foreground">of {formatBytes(disk.totalBytes)}</span>
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn('h-full rounded-full transition-[width] duration-700', diskTone)}
                  style={{ width: `${Math.min(100, disk.percent)}%` }}
                />
              </div>
            </div>
          )}
          <div className="divide-y">
            <Row label="Last backup">
              {schedule?.lastRunAt ? (
                <span className="inline-flex items-center gap-2">
                  {timeAgo(parseServerTime(schedule.lastRunAt))}
                  <Badge variant={lastOk ? 'success' : 'danger'} className="rounded-md px-1.5 text-[10px]">
                    {lastOk ? 'OK' : 'Failed'}
                  </Badge>
                </span>
              ) : (
                <span className="text-muted-foreground">Never</span>
              )}
            </Row>
            <Row label="Schedule">
              {/* The server (and the scheduler) run on UTC. */}
              {schedule?.enabled ? `Daily at ${schedule.time} UTC` : <span className="text-muted-foreground">Off</span>}
            </Row>
            <Row label="Stored">
              {backups ? `${backups.length} · ${formatBytes(total)}` : '—'}
            </Row>
          </div>
        </div>
      )}
    </PanelCard>
  );
}
