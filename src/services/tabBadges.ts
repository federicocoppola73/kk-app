import { useSyncExternalStore } from 'react';

/** Tiny shared store for the red counters on the bottom tab bar (set by App, read by TabBar). */
type TabName = 'home' | 'challenges' | 'play' | 'profile';

const counts: Record<TabName, number> = { home: 0, challenges: 0, play: 0, profile: 0 };
const listeners = new Set<() => void>();

export function setTabBadge(tab: TabName, count: number): void {
  const next = Math.max(0, Math.floor(count));
  if (counts[tab] === next) return;
  counts[tab] = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function useTabBadge(tab: TabName): number {
  return useSyncExternalStore(subscribe, () => counts[tab], () => 0);
}
