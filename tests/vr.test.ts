import { describe, it, expect } from 'vitest';
import { StoryDirector, type Chapter } from '../src/systems/StoryDirector';
import { Encounter } from '../src/systems/Encounter';
import { VR, VR_FOES } from '../src/config/balance';
import { CHAPTERS } from '../src/vr/chapters';

const chapters: Chapter[] = [
  {
    id: 'a', title: 'A', beats: [
      { t: 'say', who: 'Jin', text: 'one' },
      { t: 'choice', prompt: 'pick', options: [{ label: 'x', flag: 'x' }, { label: 'y', flag: 'y' }, { label: 'bad', retry: 'no' }] },
      { t: 'branch', flag: 'x', yes: [{ t: 'say', who: 'Jin', text: 'X' }], no: [{ t: 'say', who: 'Jin', text: 'Y' }] },
    ],
  },
  { id: 'b', title: 'B', beats: [{ t: 'targets', count: 2, time: 5, fail: [{ t: 'say', who: 'M', text: 'again' }] }, { t: 'end' }] },
];

describe('StoryDirector', () => {
  it('walks beats, resolves branches and rolls into the next chapter', () => {
    const d = new StoryDirector(chapters);
    d.start(0);
    expect(d.beat).toMatchObject({ t: 'say', text: 'one' });
    d.next();
    expect(d.choose(0)).toEqual({});
    expect(d.beat).toMatchObject({ t: 'say', text: 'X' });
    d.next();
    expect(d.chapterIndex).toBe(0);
    expect(d.beat).toMatchObject({ t: 'targets' });
    expect(d.chapterIndex).toBe(1);
  });

  it('takes the other branch when the flag is unset', () => {
    const d = new StoryDirector(chapters);
    d.start(0); d.next(); d.choose(1);
    expect(d.beat).toMatchObject({ text: 'Y' });
    expect(d.flags).toEqual({ y: true });
  });

  it('keeps a question up after a wrong answer', () => {
    const d = new StoryDirector(chapters);
    d.start(0); d.next();
    expect(d.choose(2)).toEqual({ retry: 'no' });
    expect(d.beat).toMatchObject({ t: 'choice' });
  });

  it('replays fail pages then the trial', () => {
    const d = new StoryDirector(chapters);
    d.start(1);
    d.fail();
    expect(d.beat).toMatchObject({ t: 'say', text: 'again' });
    d.next();
    expect(d.beat).toMatchObject({ t: 'targets' });
  });

  it('clears flags when a new run starts', () => {
    const d = new StoryDirector(chapters);
    d.start(0); d.next(); d.choose(0);
    d.start(0);
    expect(d.flags).toEqual({});
  });

  it('is finished after the last chapter', () => {
    const d = new StoryDirector(chapters);
    d.start(1); d.next(); d.next();
    expect(d.beat).toBeNull();
    expect(d.finished).toBe(true);
  });

  it('peeks at upcoming beats', () => {
    const d = new StoryDirector(chapters);
    d.start(0);
    expect(d.upcoming(1)[0]).toMatchObject({ t: 'choice' });
  });
});

describe('Book One script for VR', () => {
  it('every chapter ends cleanly and every choice is answerable', () => {
    expect(CHAPTERS.length).toBe(7);
    for (const c of CHAPTERS) {
      for (const b of c.beats) if (b.t === 'choice') expect(b.options.some((o) => !o.retry)).toBe(true);
      for (const b of c.beats) if (b.t === 'fight') for (const f of b.foes) expect(VR_FOES[f.kind as keyof typeof VR_FOES]).toBeDefined();
    }
    expect(CHAPTERS.at(-1)!.beats.at(-1)).toEqual({ t: 'end' });
  });
});

const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };

describe('Encounter', () => {
  it('spawns in front, within the arc and distance band', () => {
    const e = new Encounter([{ kind: 'goblin', count: 1 }], VR_FOES, VR, seq([0.5, 0]));
    e.update(0.01, 0, 0, 0, -1);
    const f = e.foes[0];
    expect(f.x).toBeCloseTo(0);
    expect(f.z).toBeCloseTo(-VR.spawnMin, 1);
  });

  it('limits how many are alive and spaces arrivals', () => {
    const e = new Encounter([{ kind: 'goblin', count: 10 }], VR_FOES, VR, seq([0.3]));
    for (let i = 0; i < 200; i++) e.update(0.1, 0, 0, 0, -1);
    expect(e.alive.length).toBe(VR.maxAlive);
  });

  it('brings bosses and fixed spots first even if listed last', () => {
    const e = new Encounter([{ kind: 'thug', count: 8 }, { kind: 'tiger', boss: true, at: [0, -17] }], VR_FOES, VR, seq([0.3]));
    e.update(0.01, 0, 0, 0, -1);
    expect(e.foes.some((f) => f.kind === 'tiger')).toBe(true);
    expect(e.foes.find((f) => f.kind === 'tiger')!.z).toBeCloseTo(-17, 1);
  });

  it('walks foes in, strikes at reach and knocks them back', () => {
    const e = new Encounter([{ kind: 'goblin', at: [0, -3] }], VR_FOES, VR);
    let struck = 0;
    for (let i = 0; i < 100; i++) struck += e.update(0.05, 0, 0, 0, -1).struck.length;
    expect(struck).toBeGreaterThan(0);
    expect(Math.hypot(e.foes[0].x, e.foes[0].z)).toBeGreaterThan(VR.reach);
  });

  it('big foes keep a larger distance', () => {
    const e = new Encounter([{ kind: 'queen', boss: true, at: [0, -6] }], VR_FOES, VR);
    let minD = Infinity;
    for (let i = 0; i < 400; i++) { e.update(0.05, 0, 0, 0, -1); minD = Math.min(minD, Math.hypot(e.foes[0].x, e.foes[0].z)); }
    expect(minD).toBeGreaterThan(3.3);
  });

  it('vital spots multiply damage, plain hits do not', () => {
    const e = new Encounter([{ kind: 'general', boss: true, vital: true, at: [0, -10] }], VR_FOES, VR);
    e.update(0.01, 0, 0, 0, -1);
    const f = e.foes[0];
    e.hit(f.id, 1, true);
    expect(f.hp).toBe(f.maxHp - VR.vitalMult);
    e.hit(f.id, 1, false);
    expect(f.hp).toBe(f.maxHp - VR.vitalMult - 1);
  });

  it('decoys vanish when the real foes are down and never block the end', () => {
    const e = new Encounter([{ kind: 'ghostHand', boss: true, at: [0, -10] }, { kind: 'clone', decoy: true, at: [3, -10] }], VR_FOES, VR);
    e.update(0.01, 0, 0, 0, -1);
    const real = e.foes.find((f) => f.kind === 'ghostHand')!;
    expect(e.done).toBe(false);
    while (!e.hit(real.id, 1)) { /* shoot */ }
    const t = e.update(0.01, 0, 0, 0, -1);
    expect(e.done).toBe(true);
    expect(t.vanished.map((f) => f.kind)).toEqual(['clone']);
  });

  it('barrels hurt everyone in the radius', () => {
    const e = new Encounter([{ kind: 'thug', at: [0, -10] }, { kind: 'thug', at: [1, -10] }, { kind: 'thug', at: [0, -20] }], VR_FOES, VR);
    e.update(0.01, 0, 0, 0, -1);
    expect(e.blast(0, -10, VR.barrelRadius, VR.barrelDamage).length).toBe(2);
    expect(e.alive.length).toBe(1);
  });
});
