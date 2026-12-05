'use client';

import { useState } from 'react';
import { Server } from 'lucide-react';

import { API_BASE_URL } from '@/lib/api';
import { cn } from '@/lib/utils';

/** The server-icon.png players see in their multiplayer list (public endpoint). */
export function ServerIcon({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted',
        className
      )}
    >
      {failed ? (
        <Server className="h-1/2 w-1/2 text-muted-foreground" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`${API_BASE_URL}/server/icon`}
          alt=""
          className="h-full w-full object-cover [image-rendering:pixelated]"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
