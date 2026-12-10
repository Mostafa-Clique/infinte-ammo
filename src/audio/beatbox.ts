// The music: a beatbox loop per mood, voiced with mouth-like drum sounds (a lip "b" kick, a "pf" snare,
// "ts" hats, tongue clicks) over a hummed bass. Driven by the plain BeatSequencer.
import { AUDIO } from '../config/balance';
import { GROOVES, type Mood } from '../config/music';
import { BeatSequencer, type Hit, type Note } from '../systems/BeatSequencer';
import type { Synth } from './synth';

export class BeatBox {
  private seq = new BeatSequencer();
  private timer: ReturnType<typeof setInterval> | null = null;
  private moodNow: Mood = 'silent';
  private enabled = true;
  /** Play-test counters. */
  readonly stats = { hits: 0, notes: 0 };

  constructor(private s: Synth) {}

  get mood(): Mood { return this.moodNow; }
  get playing(): Mood | 'silent' {
    const g = this.seq.current;
    return (Object.keys(GROOVES) as Exclude<Mood, 'silent'>[]).find((k) => GROOVES[k] === g) ?? 'silent';
  }

  /** Start ticking once the context exists. Safe to call more than once. */
  start(): void {
    if (this.timer || !this.s.ctx) return;
    this.timer = setInterval(() => this.tick(), AUDIO.tick * 1000);
    this.apply();
  }

  setMood(m: Mood): void {
    if (m === this.moodNow) return;
    this.moodNow = m;
    this.apply();
  }

  setEnabled(on: boolean): void {
    if (on === this.enabled) return;
    this.enabled = on;
    this.apply();
  }

  private apply(): void {
    const c = this.s.ctx;
    if (!c) return;
    const g = this.enabled && this.moodNow !== 'silent' ? GROOVES[this.moodNow] : null;
    this.seq.set(g, c.currentTime + 0.05);
  }

  /** Book the next notes. Runs on a timer; the VR render loop calls it too (timers can lag in XR). */
  tick(): void {
    const c = this.s.ctx;
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const { hits, notes } = this.seq.advance(now, now + AUDIO.lookahead, AUDIO.lateSkip);
    for (const h of hits) this.drum(h);
    for (const n of notes) this.note(n);
    this.stats.hits += hits.length; this.stats.notes += notes.length;
  }

  private drum(h: Hit): void {
    const s = this.s; const v = h.vel * (0.9 + Math.random() * 0.2); const t = h.time;
    switch (h.lane) {
      case 'kick': // "b": a lip pop that drops in pitch, with a little breath
        s.tone(150, 0.2, 0.85 * v, 'sine', 0.3, t, 'music');
        s.burst(0.05, 280, 0.35 * v, 0.8, 'lowpass', t, 'music');
        s.burst(0.008, 2500, 0.18 * v, 1, 'highpass', t, 'music', true);
        break;
      case 'snare': // "pf" / "k": a puff of noise with a short throat tone
        s.burst(0.13, 1900, 0.55 * v, 0.9, 'bandpass', t, 'music', true);
        s.burst(0.09, 4200, 0.16 * v, 1, 'highpass', t, 'music', true);
        s.tone(240, 0.05, 0.18 * v, 'triangle', 0.6, t, 'music');
        break;
      case 'hat': // "ts"
        s.burst(0.035, 7500, 0.2 * v, 1, 'highpass', t, 'music', true);
        break;
      case 'open': // "tss"
        s.burst(0.18, 6200, 0.14 * v, 1, 'highpass', t, 'music', true);
        break;
      case 'click': // tongue click
        s.burst(0.015, 3000, 0.3 * v, 6, 'bandpass', t, 'music', true);
        s.tone(1300, 0.02, 0.06 * v, 'sine', 0.8, t, 'music');
        break;
    }
  }

  private note(n: Note): void {
    const len = Math.max(0.06, n.len * 0.92);
    if (n.part === 'bass') this.s.hum(n.hz, len, 0.34, n.time, 420, 'triangle');
    else this.s.hum(n.hz, len, 0.07, n.time, 1800, 'square');
  }
}
