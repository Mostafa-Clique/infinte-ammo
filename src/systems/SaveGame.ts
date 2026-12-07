// Client-side save: one slot, the run state plus where in the story it was. Plain TypeScript.
import type { KeyValueStore } from './Achievements';

export const SAVE_VERSION = 1;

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
  constructor(private store: KeyValueStore | null, private key = 'infinite-ammo.save') {}

  write(step: number, label: string, run: R, now = Date.now()): boolean {
    const data: SaveData<R> = { v: SAVE_VERSION, step, label, savedAt: now, run };
    try { this.store?.set(this.key, JSON.stringify(data)); return !!this.store; } catch { return false; }
  }

  read(): SaveData<R> | null {
    try {
      const raw = this.store?.get(this.key);
      if (!raw) return null;
      const d = JSON.parse(raw) as SaveData<R>;
      if (d.v !== SAVE_VERSION || typeof d.step !== 'number' || !d.run) return null;
      return d;
    } catch { return null; }
  }

  clear(): void { try { this.store?.set(this.key, ''); } catch { /* blocked */ } }
}
