// Audio switches (music, effects, voices), kept in the browser so both editions share them. Plain TypeScript.
import type { KeyValueStore } from './Achievements';

export interface AudioSwitches { music: boolean; sfx: boolean; voice: boolean }
export type AudioChannel = keyof AudioSwitches;
export const AUDIO_KEY = 'infinite-ammo.audio';
const DEFAULTS: AudioSwitches = { music: true, sfx: true, voice: true };

export class AudioPrefs {
  private s: AudioSwitches = { ...DEFAULTS };
  private listeners = new Set<(s: AudioSwitches) => void>();

  constructor(private store: KeyValueStore | null, private key = AUDIO_KEY) {
    try {
      const raw = store?.get(key);
      if (raw) {
        const j = JSON.parse(raw) as Partial<AudioSwitches>;
        for (const k of Object.keys(DEFAULTS) as AudioChannel[]) if (typeof j[k] === 'boolean') this.s[k] = j[k]!;
      }
    } catch { /* bad JSON: defaults */ }
  }

  get(c: AudioChannel): boolean { return this.s[c]; }
  all(): AudioSwitches { return { ...this.s }; }

  set(c: AudioChannel, on: boolean): void {
    if (this.s[c] === on) return;
    this.s[c] = on;
    try { this.store?.set(this.key, JSON.stringify(this.s)); } catch { /* storage full or blocked */ }
    for (const fn of [...this.listeners]) fn(this.all());
  }

  toggle(c: AudioChannel): boolean { this.set(c, !this.s[c]); return this.s[c]; }

  onChange(fn: (s: AudioSwitches) => void): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn); }
}
