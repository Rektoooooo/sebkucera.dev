'use client';

import { useRequireAuth } from '@/lib/auth-context';
import { ServerStatusProvider } from '@/lib/server-status-context';
import { Sidebar, Topbar } from '@/components/layout/sidebar';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ready = useRequireAuth();

  if (!ready) {
    return <div className="min-h-screen bg-sidebar" />;
  }

  // Inset layout: the sidebar sits on the outer shell colour and the page
  // content lives in a rounded panel next to it (full-bleed on mobile).
  return (
    <ServerStatusProvider>
      <div className="flex min-h-screen bg-sidebar">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2">
          <div className="flex flex-1 flex-col bg-background lg:rounded-xl lg:border lg:shadow-sm">
            <Topbar />
            <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
          </div>
        </div>
      </div>
    </ServerStatusProvider>
  );
}
