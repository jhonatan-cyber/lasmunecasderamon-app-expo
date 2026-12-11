import { useSyncExternalStore } from 'react';

let openModals = 0;
const listeners = new Set<() => void>();

function subscriptionFor(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setModalLayerOpen(open: boolean): void {
  const next = Math.max(0, openModals + (open ? 1 : -1));
  if (next === openModals) return;
  openModals = next;
  for (const listener of listeners) listener();
}

export function useModalLayerOpen(): boolean {
  return useSyncExternalStore(subscriptionFor, () => openModals > 0, () => false);
}
