// Client-side save: one slot, the run state plus where in the story it was. Plain TypeScript.
import type { KeyValueStore } from './Achievements';

/** 2 (2026-12-07): two steps inserted before the bonus chapter. */
export const SAVE_VERSION = 2;

/** Upgrades an older save's step index (or returns null to drop it). */
export type Migrate = (step: number, fromVersion: number) => number | null;

export interface SaveData<R = unknown> {
  v: number;
  /** Flow step to resume at (a story, act, shop or end step). */
  step: number;
  /** Human label, e.g. "Act 2: The Newcomer Exam". */
  label: string;
  savedAt: number;
  run: R;
}

export class SaveSlot<R = unknown> {
  constructor(private store: KeyValueStore | null, private key = 'infinite-ammo.save', private migrate: Migrate | null = null) {}

  write(step: number, label: string, run: R, now = Date.now()): boolean {
    const data: SaveData<R> = { v: SAVE_VERSION, step, label, savedAt: now, run };
    try { this.store?.set(this.key, JSON.stringify(data)); return !!this.store; } catch { return false; }
  }

  read(): SaveData<R> | null {
    try {
      const raw = this.store?.get(this.key);
      if (!raw) return null;
      const d = JSON.parse(raw) as SaveData<R>;
      if (typeof d.step !== 'number' || !d.run || typeof d.v !== 'number' || d.v > SAVE_VERSION) return null;
      if (d.v < SAVE_VERSION) {
        const step = this.migrate?.(d.step, d.v) ?? null;
        if (step === null) return null;
        d.step = step; d.v = SAVE_VERSION;
      }
      return d;
    } catch { return null; }
  }

  clear(): void { try { this.store?.set(this.key, ''); } catch { /* blocked */ } }
}
