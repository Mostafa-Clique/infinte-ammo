// Step sequencer for the beatbox music. Plain TypeScript: it only works out which drum hits and notes
// fall in a window of time; an audio layer turns them into sound. Mood changes land on the next beat, starting the new loop from its top.
import type { Groove } from '../config/music';

export type Lane = 'kick' | 'snare' | 'hat' | 'open' | 'click';
export interface Hit { time: number; lane: Lane; vel: number }
export interface Note { time: number; part: 'bass' | 'lead'; semis: number; len: number; hz: number }
/** switchAt: when a new groove (or silence) took over in this window, so held notes of the old one can be cut there. */
export interface Tick { hits: Hit[]; notes: Note[]; switchAt?: number }

export const STEPS = 16;
const LANES: Lane[] = ['kick', 'snare', 'hat', 'open', 'click'];

/** Length of one sixteenth step, seconds. */
export function stepLen(bpm: number): number { return 60 / bpm / 4; }

/** Hz of a note `semis` semitones above `root`. */
export function noteHz(root: number, semis: number): number { return root * Math.pow(2, semis / 12); }

export class BeatSequencer {
  private groove: Groove | null = null;
  private pending: Groove | null | undefined = undefined;
  private bar = 0;
  private step = 0;
  /** Start time of the next unbooked step. */
  private next = 0;

  get current(): Groove | null { return this.groove; }
  get position(): { bar: number; step: number } { return { bar: this.bar, step: this.step }; }

  /** Switch groove. From silence it starts at `now`; otherwise on the next beat (every 4th step). null stops there. */
  set(g: Groove | null, now: number): void {
    if (g === this.groove) { this.pending = undefined; return; }
    if (!this.groove) { this.groove = g; this.bar = 0; this.step = 0; this.next = now; this.pending = undefined; return; }
    this.pending = g;
  }

  /** Book every step that starts before `until`. Steps already in the past are skipped (a stalled tab), not crammed. */
  advance(now: number, until: number, lateSkip = 0.02): Tick {
    const out: Tick = { hits: [], notes: [] };
    if (!this.groove) return out;
    if (this.next < now - 0.25) {
      // The page slept: rejoin on the beat instead of firing a backlog.
      const len = stepLen(this.groove.bpm);
      const missed = Math.ceil((now - this.next) / len);
      this.next += missed * len;
      const total = this.step + missed;
      this.bar += Math.floor(total / STEPS);
      this.step = total % STEPS;
    }
    while (this.groove && this.next < until) {
      if (this.step % 4 === 0 && this.pending !== undefined) {
        this.groove = this.pending; this.pending = undefined; this.bar = 0; this.step = 0;
        out.switchAt = this.next;
        if (!this.groove) break;
      }
      const g = this.groove;
      const len = stepLen(g.bpm);
      const bar = g.bars[this.bar % g.bars.length];
      const t = this.next + (this.step % 2 === 1 ? g.swing * len : 0);
      // A step already in the past (a short hitch) is skipped rather than played late on top of the next one.
      if (t < now - lateSkip) { this.next += len; this.step += 1; if (this.step >= STEPS) { this.step = 0; this.bar += 1; } continue; }
      for (const lane of LANES) {
        const c = bar[lane][this.step];
        if (c === 'x' || c === 'o') out.hits.push({ time: t, lane, vel: (c === 'x' ? 1 : 0.45) * g.gain });
      }
      for (const part of ['bass', 'lead'] as const) {
        const seq = bar[part];
        const v = seq?.[this.step];
        if (typeof v !== 'number') continue;
        let held = 1;
        while (this.step + held < STEPS && seq![this.step + held] === '-') held++;
        out.notes.push({ time: t, part, semis: v, len: held * len, hz: noteHz(g.root, v) });
      }
      this.next += len;
      this.step += 1;
      if (this.step >= STEPS) { this.step = 0; this.bar += 1; }
    }
    return out;
  }
}
