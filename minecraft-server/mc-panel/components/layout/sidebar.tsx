'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Archive,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Package,
  Settings2,
  Users,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import { useServerStatus } from '@/lib/server-status-context';
import { usePanelInfo } from '@/lib/use-panel-info';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ServerIcon } from '@/components/server/server-icon';

const NAV_GROUPS = [
  {
    label: 'Server',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/map', label: 'Map', icon: Map },
      { href: '/players', label: 'Players', icon: Users },
    ],
  },
  {
    label: 'Manage',
    items: [
      { href: '/mods', label: 'Mods', icon: Package },
      { href: '/backups', label: 'Backups', icon: Archive },
      { href: '/settings', label: 'Settings', icon: Settings2 },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function Brand() {
  const info = usePanelInfo();
  return (
    <div className="flex items-center gap-3 px-2">
      <ServerIcon className="size-9" />
      <div className="min-w-0 leading-tight">
        <div className="truncate text-sm font-semibold">Minecraft Server</div>
        <div className="truncate text-xs text-muted-foreground">
          {info ? `${capitalize(info.loader)} ${info.mcVersion}` : 'Control panel'}
        </div>
      </div>
    </div>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Shared nav content for the desktop sidebar and the mobile drawer. */
function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { logout } = useAuth();

  return (
    <div className="flex h-full flex-col gap-6 px-3 py-4">
      <Brand />

      <nav className="flex flex-1 flex-col gap-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            <div className="px-2 pb-1 text-xs font-medium text-muted-foreground/80">
              {group.label}
            </div>
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-9 items-center gap-2.5 rounded-md px-2 text-sm transition-colors',
                    active
                      ? 'bg-sidebar-accent font-medium text-foreground'
                      : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-3 rounded-lg border bg-background/40 p-2">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-accent text-xs font-semibold">
          A
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-sm font-medium">admin</div>
          <div className="truncate text-xs text-muted-foreground">Signed in</div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground"
          onClick={logout}
          aria-label="Log out"
          title="Log out"
        >
          <LogOut />
        </Button>
      </div>
    </div>
  );
}

/** Desktop sidebar — hidden on small screens (the top bar's menu opens it). */
export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
      <SidebarNav />
    </aside>
  );
}

function StatusIndicator() {
  const { status } = useServerStatus();
  const online = status?.online === true;

  return (
    <div className="flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs">
      <span className="relative flex size-2">
        {online && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
        )}
        <span
          className={cn(
            'relative inline-flex size-2 rounded-full',
            status === null ? 'bg-muted-foreground' : online ? 'bg-success' : 'bg-destructive'
          )}
        />
      </span>
      {status === null ? (
        <span className="text-muted-foreground">Checking…</span>
      ) : online ? (
        <span className="font-medium">
          Online
          {status.players && (
            <span className="font-normal tabular-nums text-muted-foreground">
              {' '}
              · {status.players.online}/{status.players.max}
            </span>
          )}
        </span>
      ) : (
        <span className="text-muted-foreground">Offline</span>
      )}
    </div>
  );
}

/** Top bar of the inset content panel: menu (mobile), page title, live status. */
export function Topbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const title = ALL_ITEMS.find((item) => item.href === pathname)?.label ?? '';

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 lg:rounded-t-xl lg:px-6">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="-ml-2 size-8 lg:hidden"
            aria-label="Open menu"
          >
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarNav onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="mr-1 h-4 w-px bg-border lg:hidden" />
      <h1 className="text-sm font-medium">{title}</h1>

      <div className="ml-auto">
        <StatusIndicator />
      </div>
    </header>
  );
}
