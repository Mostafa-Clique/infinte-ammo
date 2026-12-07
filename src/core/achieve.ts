// The one Achievements record for this browser, kept in localStorage when the page allows it.
import { ACHIEVEMENTS, Achievements, type KeyValueStore } from '../systems/Achievements';
import { bus } from './events';

export function browserStore(): KeyValueStore | null {
  try {
    const ls = window.localStorage;
    return { get: (k) => ls.getItem(k), set: (k, v) => ls.setItem(k, v) };
  } catch { return null; }
}

export const achievements = new Achievements(typeof window === 'undefined' ? null : browserStore());

/** Unlock and announce (the HUD shows a toast). */
export function award(id: string): void {
  if (achievements.unlock(id)) bus.emit('achievement', { id, name: ACHIEVEMENTS.find((a) => a.id === id)?.name ?? id });
}
