'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { PanelInfo } from '@/lib/types';

// GET / never changes while the panel runs; share one request across the
// sidebar and the dashboard instead of fetching it per component.
let cached: Promise<PanelInfo> | null = null;

export function usePanelInfo(): PanelInfo | null {
  const [info, setInfo] = useState<PanelInfo | null>(null);

  useEffect(() => {
    let alive = true;
    cached ??= api.get<PanelInfo>('/');
    cached
      .then((value) => alive && setInfo(value))
      .catch(() => {
        cached = null; // let the next mount retry
      });
    return () => {
      alive = false;
    };
  }, []);

  return info;
}
