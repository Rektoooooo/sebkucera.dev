'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ChevronRight, Eraser, SquareTerminal } from 'lucide-react';
import { toast } from 'sonner';

import { api, WS_BASE_URL } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const MAX_LINES = 1000;

// "[14:38:23] [Server thread/INFO]: message" → dim prefix, coloured message.
const LOG_PREFIX_RE = /^(\[[^\]]*\]\s*\[[^\]]*\]:?\s?)(.*)$/;

function LogLine({ line }: { line: string }) {
  const tone = line.startsWith('> ')
    ? 'text-chart-2'
    : /\/WARN\]|\bWARN\b/.test(line)
      ? 'text-warning'
      : /\/ERROR\]|\bERROR\b|Exception/.test(line)
        ? 'text-red-400'
        : 'text-zinc-300';
  const m = LOG_PREFIX_RE.exec(line);
  return (
    <div className="whitespace-pre-wrap break-all">
      {m ? (
        <>
          <span className="text-zinc-500">{m[1]}</span>
          <span className={tone}>{m[2]}</span>
        </>
      ) : (
        <span className={tone}>{line}</span>
      )}
    </div>
  );
}
const MAX_RECONNECT_DELAY_MS = 30_000;

type ConnState = 'connecting' | 'connected' | 'reconnecting';

export function LogViewer({ className }: { className?: string }) {
  const [lines, setLines] = useState<string[]>([]);
  const [connState, setConnState] = useState<ConnState>('connecting');
  const [autoScroll, setAutoScroll] = useState(true);
  const [command, setCommand] = useState('');
  const [sending, setSending] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempts = useRef(0);
  const unmounted = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);
  const historyRef = useRef<string[]>([]);
  const historyIndex = useRef(-1);

  const appendChunk = useCallback((chunk: string) => {
    const newLines = chunk.split('\n').filter((l) => l.length > 0);
    if (!newLines.length) return;
    setLines((prev) => [...prev, ...newLines].slice(-MAX_LINES));
  }, []);

  // Initial backfill so the pane isn't empty until something happens.
  useEffect(() => {
    let cancelled = false;
    api
      .request<Response>('/logs/last?lines=200')
      .then(async (res) => {
        const text = await (res as Response).text();
        if (!cancelled && text) {
          setLines(text.split('\n').filter((l) => l.length > 0).slice(-MAX_LINES));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const connect = useCallback(() => {
    const token = localStorage.getItem('token');
    if (!token || unmounted.current) return;

    const ws = new WebSocket(`${WS_BASE_URL}/ws/logs`);
    wsRef.current = ws;
    let authed = false;

    ws.onopen = () => {
      // Auth handshake: first frame is the JWT, server replies "__ok__".
      ws.send(token);
    };

    ws.onmessage = (event) => {
      if (!authed) {
        if (event.data === '__ok__') {
          authed = true;
          reconnectAttempts.current = 0;
          setConnState('connected');
        }
        return;
      }
      if (event.data) appendChunk(event.data); // empty frames are keepalives
    };

    ws.onclose = (event) => {
      wsRef.current = null;
      if (unmounted.current) return;
      if (event.code === 1008) {
        // Auth rejected — token is stale.
        localStorage.removeItem('token');
        window.location.href = `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/login`;
        return;
      }
      setConnState('reconnecting');
      const delay = Math.min(
        1000 * 2 ** reconnectAttempts.current,
        MAX_RECONNECT_DELAY_MS
      );
      reconnectAttempts.current += 1;
      reconnectTimer.current = setTimeout(connect, delay);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [appendChunk]);

  useEffect(() => {
    unmounted.current = false;
    connect();
    return () => {
      unmounted.current = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  // Autoscroll on new lines
  useEffect(() => {
    if (autoScrollRef.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 50;
    autoScrollRef.current = nearBottom;
    setAutoScroll(nearBottom);
  };

  const toggleAutoScroll = () => {
    const next = !autoScroll;
    autoScrollRef.current = next;
    setAutoScroll(next);
    if (next && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  const sendCommand = async () => {
    const cmd = command.trim();
    if (!cmd || sending) return;
    setSending(true);
    try {
      await api.post('/server/command', { command: cmd });
      appendChunk(`> ${cmd}`);
      historyRef.current = [...historyRef.current.slice(-49), cmd];
      historyIndex.current = -1;
      setCommand('');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to send command');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendCommand();
      return;
    }
    const history = historyRef.current;
    if (e.key === 'ArrowUp' && history.length) {
      e.preventDefault();
      const next =
        historyIndex.current === -1
          ? history.length - 1
          : Math.max(0, historyIndex.current - 1);
      historyIndex.current = next;
      setCommand(history[next]);
    } else if (e.key === 'ArrowDown' && historyIndex.current !== -1) {
      e.preventDefault();
      const next = historyIndex.current + 1;
      if (next >= history.length) {
        historyIndex.current = -1;
        setCommand('');
      } else {
        historyIndex.current = next;
        setCommand(history[next]);
      }
    }
  };

  const connected = connState === 'connected';

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <SquareTerminal className="size-4 text-muted-foreground" />
          <span className="text-sm font-medium">Console</span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px]',
              connected
                ? 'bg-success/10 text-success'
                : connState === 'reconnecting'
                  ? 'bg-warning/10 text-warning'
                  : 'bg-muted text-muted-foreground'
            )}
          >
            <span
              className={cn(
                'size-1.5 rounded-full',
                connected ? 'bg-success' : connState === 'reconnecting' ? 'bg-warning' : 'bg-muted-foreground'
              )}
            />
            {connected ? 'Live' : connState === 'reconnecting' ? 'Reconnecting' : 'Connecting'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className={cn('size-8', autoScroll ? 'text-foreground' : 'text-muted-foreground')}
            onClick={toggleAutoScroll}
            aria-pressed={autoScroll}
            title={autoScroll ? 'Auto-scroll on' : 'Auto-scroll off'}
          >
            <ArrowDownToLine />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground"
            onClick={() => setLines([])}
            title="Clear"
          >
            <Eraser />
          </Button>
        </div>
      </div>

      {/* The scroller is absolutely positioned so its content never sizes the
          card: the console takes whatever height its grid row gives it
          (never less than 420px) instead of growing with the log. */}
      <div className="relative min-h-[420px] flex-1 bg-black/40">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="absolute inset-0 overflow-y-auto px-4 py-3 font-mono text-[12px] leading-5"
        >
          {lines.length === 0 ? (
            <div className="flex h-full items-center justify-center font-sans text-sm text-muted-foreground">
              No output yet. Waiting for the server…
            </div>
          ) : (
            lines.map((line, i) => <LogLine key={i} line={line} />)
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 border-t bg-background/40 px-3 py-2">
        <ChevronRight className="size-4 shrink-0 text-success" />
        <input
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={connected ? 'Run a command… (say Hello, list, time set day) · ↑↓ history' : 'Console not connected'}
          aria-label="Server command"
          className="h-8 min-w-0 flex-1 bg-transparent font-mono text-[13px] outline-none placeholder:font-sans placeholder:text-muted-foreground disabled:opacity-50"
          disabled={!connected}
        />
        <Button
          size="sm"
          variant="secondary"
          onClick={sendCommand}
          loading={sending}
          disabled={!connected || !command.trim()}
        >
          Send
        </Button>
      </div>
    </div>
  );
}
