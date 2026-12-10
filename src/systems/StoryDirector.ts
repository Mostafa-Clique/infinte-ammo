// VR story edition: walks a list of chapters beat by beat. Plain TypeScript, no rendering.
// The VR scene shows the current beat and reports back with next(), choose() or fail().

export interface FoeSpawn {
  kind: string;
  count?: number;
  /** Fixed spot (metres, relative to the player's station). Default: an arc in front. */
  at?: [number, number];
  boss?: boolean;
  /** Has a glowing "shoot here" sticker. */
  vital?: boolean;
  /** Fake: vanishes when the fight's real foes are down, never counts toward the end. */
  decoy?: boolean;
}

export interface ChoiceOption { label: string; flag?: string; /** A wrong answer: show this and ask again. */ retry?: string }

export type Beat =
  | { t: 'chapter'; title: string; sub: string }
  | { t: 'set'; set: string }
  | { t: 'go'; station: number }
  | { t: 'say'; who: string; text: string }
  | { t: 'choice'; who?: string; prompt: string; options: ChoiceOption[] }
  | { t: 'fight'; objective: string; foes: FoeSpawn[] }
  | { t: 'targets'; count: number; time: number; fail: Beat[] }
  | { t: 'wheel'; result: string }
  /** A quiet moment: look around for story details, continue when ready. */
  | { t: 'look'; hint: string }
  | { t: 'branch'; flag: string; yes: Beat[]; no: Beat[] }
  | { t: 'end' };

export interface Chapter { id: string; title: string; beats: Beat[] }

export class StoryDirector {
  readonly flags: Record<string, boolean> = {};
  private queue: Beat[] = [];
  private pos = 0;
  private ch = -1;

  constructor(readonly chapters: Chapter[]) {}

  get chapterIndex(): number { return this.ch; }
  get chapter(): Chapter | undefined { return this.chapters[this.ch]; }
  get finished(): boolean { return this.ch >= this.chapters.length; }

  /** Start (or restart) a chapter. */
  start(index: number): void {
    if (index <= 0) for (const k of Object.keys(this.flags)) delete this.flags[k];
    this.ch = Math.max(0, Math.min(index, this.chapters.length));
    this.queue = this.chapter ? [...this.chapter.beats] : [];
    this.pos = 0;
  }

  /** The beat to show now; branches resolve themselves. Null once every chapter is done. */
  get beat(): Beat | null {
    for (;;) {
      if (this.finished || this.ch < 0) return null;
      const b = this.queue[this.pos];
      if (!b) { this.start(this.ch + 1); continue; }
      if (b.t === 'branch') {
        this.queue.splice(this.pos, 1, ...(this.flags[b.flag] ? b.yes : b.no));
        continue;
      }
      return b;
    }
  }

  /** The next n beats after the current one, without resolving branches (for staging who is about to speak or fight). */
  upcoming(n: number): Beat[] {
    return this.queue.slice(this.pos + 1, this.pos + 1 + n);
  }

  /** The current beat is finished. */
  next(): void {
    if (this.beat) this.pos += 1;
  }

  /** Answer a choice beat. A wrong answer returns its retry text and keeps the question up. */
  choose(i: number): { retry?: string } {
    const b = this.beat;
    if (!b || b.t !== 'choice') throw new Error('not a choice');
    const o = b.options[i];
    if (!o) throw new Error(`no option ${i}`);
    if (o.retry) return { retry: o.retry };
    if (o.flag) this.flags[o.flag] = true;
    this.pos += 1;
    return {};
  }

  /** A timed trial was failed: play its fail pages, then the trial again. */
  fail(): void {
    const b = this.beat;
    if (!b || b.t !== 'targets') throw new Error('not a trial');
    this.queue.splice(this.pos, 0, ...b.fail);
  }
}
