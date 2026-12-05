'use client';

import { api } from '@/lib/api';
import { usePoll } from '@/lib/use-poll';
import { useServerStatus } from '@/lib/server-status-context';
import { usePanelInfo } from '@/lib/use-panel-info';
import type {
  Backup,
  Metrics,
  MetricsHistory,
  PlayersData,
  ScheduleConfig,
  SessionEvent,
} from '@/lib/types';
import { Card } from '@/components/ui/card';
import { LogViewer } from '@/components/server/log-viewer';
import { ServerHeader } from '@/components/dashboard/server-header';
import { SectionCards } from '@/components/dashboard/section-cards';
import { ActivityChart } from '@/components/dashboard/activity-chart';
import { OnlinePlayers, RecentActivity, StorageBackups } from '@/components/dashboard/side-panels';

export default function DashboardPage() {
  const { status } = useServerStatus();
  const info = usePanelInfo();

  // Cheap, live numbers poll fast; log parsing and backup info poll slowly.
  const metrics = usePoll<Metrics>(() => api.get('/system/metrics'), 5_000);
  const players = usePoll<PlayersData>(() => api.get('/players'), 15_000);
  const history = usePoll<MetricsHistory>(() => api.get('/system/metrics/history?hours=24'), 60_000);
  const sessions = usePoll<{ events: SessionEvent[] }>(() => api.get('/players/sessions?days=1'), 60_000);
  const schedule = usePoll<ScheduleConfig>(() => api.get('/backups/schedule'), 60_000);
  const backups = usePoll<{ backups: Backup[] }>(() => api.get('/backups/list'), 60_000);

  const online = status?.online === true;
  const names = online ? (players.data?.online ?? []).map((p) => p.name) : [];

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <ServerHeader />

      <SectionCards
        status={status}
        metrics={metrics.data}
        history={history.data?.points ?? null}
        playerNames={players.data ? names : null}
      />

      <ActivityChart points={history.data?.points ?? null} loading={history.loading} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Deliberately outside any loading conditional so the WebSocket
            connection survives status refreshes. */}
        <Card className="flex flex-col overflow-hidden xl:col-span-2">
          <LogViewer className="flex-1" />
        </Card>

        <div className="flex flex-col gap-6">
          <OnlinePlayers
            names={names}
            ops={(players.data?.ops ?? []).map((o) => o.name)}
            serverOnline={online}
            address={info?.address}
            loading={status === null || (online && players.loading)}
          />
          <RecentActivity events={sessions.data?.events ?? []} loading={sessions.loading} />
          <StorageBackups
            metrics={metrics.data}
            schedule={schedule.data}
            backups={backups.data?.backups ?? null}
            loading={metrics.loading && schedule.loading}
          />
        </div>
      </div>
    </div>
  );
}
