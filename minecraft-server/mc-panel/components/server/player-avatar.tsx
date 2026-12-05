'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * A player's skin face from mc-heads.net, looked up by name so it also works
 * for offline-mode UUIDs. Falls back to the initial when the image fails.
 */
export function PlayerAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      title={name}
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-xs font-semibold uppercase text-muted-foreground',
        className
      )}
    >
      {failed ? (
        name.charAt(0)
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://mc-heads.net/avatar/${encodeURIComponent(name)}/64`}
          alt=""
          loading="lazy"
          className="h-full w-full [image-rendering:pixelated]"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
