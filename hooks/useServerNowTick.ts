import { useEffect, useState } from 'react';

export function useServerNowTick(active = true): number {

const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [active]);

  return now;
}

export function formatRemainingSeconds(seconds: number): string {
  const absSecs = isNaN(seconds) ? 0 : Math.max(0, Math.floor(Math.abs(seconds)));
  const minutes = Math.floor(absSecs / 60);
  const secs = absSecs % 60;
  return `${seconds < 0 ? '-' : ''}${minutes}:${secs.toString().padStart(2, '0')}`;
}
