'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Loader2, Play, RotateCcw, Square } from 'lucide-react';
import { toast } from 'sonner';

import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useServerStatus } from '@/lib/server-status-context';
import { usePanelInfo } from '@/lib/use-panel-info';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ServerIcon } from '@/components/server/server-icon';

type Action = 'start' | 'stop' | 'restart';

const PENDING_LABEL: Record<Action, string> = {
  start: 'Starting…',
  stop: 'Stopping…',
  restart: 'Restarting…',
};

export function ServerHeader() {
  const { status, refetch } = useServerStatus();
  const info = usePanelInfo();
  const [busy, setBusy] = useState<Action | null>(null);
  // After a request returns, the server still needs time to boot or save.
  // Keep the buttons locked until the status poll shows the expected state.
  const [pending, setPending] = useState<{ action: Action; sawOffline: boolean } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!pending || !status) return;
    const { action, sawOffline } = pending;
    if (action === 'stop' && !status.online) setPending(null);
    else if (action === 'start' && status.online) setPending(null);
    else if (action === 'restart') {
      if (!status.online && !sawOffline) setPending({ action, sawOffline: true });
      else if (status.online && sawOffline) setPending(null);
    }
  }, [status, pending]);

  useEffect(() => {
    if (!pending) return;
    const id = setTimeout(() => setPending(null), 120_000);
    return () => clearTimeout(id);
  }, [pending?.action]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (action: Action) => {
    setBusy(action);
    try {
      await api.post(`/server/${action}`);
      setPending({ action, sawOffline: false });
      toast.success(
        action === 'start'
          ? 'Server is starting'
          : action === 'stop'
            ? 'Server is stopping'
            : 'Server is restarting'
      );
      await refetch();
    } catch (err: any) {
      toast.error(err?.message || `Failed to ${action} the server`);
    } finally {
      setBusy(null);
    }
  };

  const address = info?.address;
  const copyAddress = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy the address');
    }
  };

  const online = status?.online === true;
  const locked = busy !== null || pending !== null || status === null;
  const working = busy ?? pending?.action ?? null;

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <ServerIcon className="size-14 rounded-xl shadow-sm" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-xl font-semibold tracking-tight">
              Minecraft Server
            </h2>
            {working && (
              <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                <Loader2 className="size-3 animate-spin" />
                {PENDING_LABEL[working]}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
            <span>
              {info ? `${info.loader.charAt(0).toUpperCase()}${info.loader.slice(1)} ${info.mcVersion}` : '…'}
            </span>
            {address && (
              <>
                <span className="size-1 rounded-full bg-muted-foreground/40" />
                <button
                  type="button"
                  onClick={copyAddress}
                  className="group inline-flex items-center gap-1.5 rounded-md font-mono text-[13px] text-foreground/85 transition-colors hover:text-foreground"
                  title="Copy server address"
                >
                  {address}
                  {copied ? (
                    <Check className="size-3.5 text-success" />
                  ) : (
                    <Copy className="size-3.5 opacity-60 transition-opacity group-hover:opacity-100" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {online ? (
          <>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={locked} loading={busy === 'restart'}>
                  {busy !== 'restart' && <RotateCcw />}
                  Restart
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Restart the server?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Everyone gets disconnected. It comes back up on its own, usually
                    within a minute.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => run('restart')}>Restart</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  disabled={locked}
                  loading={busy === 'stop'}
                  className={cn('text-red-400 hover:bg-destructive/10 hover:text-red-300')}
                >
                  {busy !== 'stop' && <Square />}
                  Stop
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Stop the server?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Everyone gets disconnected and the world is saved.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={() => run('stop')}>
                    Stop server
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : (
          <Button onClick={() => run('start')} disabled={locked} loading={busy === 'start'}>
            {busy !== 'start' && <Play />}
            Start server
          </Button>
        )}
      </div>
    </div>
  );
}
