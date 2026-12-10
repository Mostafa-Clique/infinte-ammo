import { describe, it, expect, vi } from 'vitest';
import { BeatSequencer, STEPS, stepLen, noteHz } from '../src/systems/BeatSequencer';
import { spokenLine, baseSpeaker, castVoices, voiceSex, voiceScore } from '../src/systems/Speech';
import { AudioPrefs } from '../src/systems/AudioPrefs';
import { Voice } from '../src/audio/voice';
import { GROOVES, type Groove } from '../src/config/music';
import { CAST_VOICES } from '../src/config/voices';
import * as S from '../src/config/script';
import { CHAPTERS } from '../src/vr/chapters';
import acts from '../src/scenes/acts.ts?raw';

const g = (bpm: number, kick = 'x...............'): Groove => ({
  bpm, swing: 0, root: 55, gain: 1,
  bars: [{ kick, snare: '................', hat: '................', open: '................', click: '................', bass: ['0', '-', '-', '.', ...Array(12).fill('.')].map((v) => (v === '0' ? 0 : v)) as Groove['bars'][0]['bass'] }],
});

describe('BeatSequencer', () => {
  it('books one bar of steps at the groove tempo, from the start time', () => {
    const s = new BeatSequencer();
    s.set(g(120), 10);
    const len = stepLen(120);
    expect(len).toBeCloseTo(0.125);
    const t = s.advance(10, 10 + len * STEPS - 1e-9);
    expect(t.hits).toHaveLength(1);
    expect(t.hits[0]).toMatchObject({ lane: 'kick', time: 10 });
    expect(t.notes).toHaveLength(1);
    expect(t.notes[0].len).toBeCloseTo(3 * len); // a note held over two '-' steps
    expect(t.notes[0].hz).toBeCloseTo(55);
    expect(s.position).toEqual({ bar: 1, step: 0 }); // all 16 booked: next is bar 1
  });

  it('never books a step twice across calls', () => {
    const s = new BeatSequencer();
    s.set(g(100, 'x.x.x.x.x.x.x.x.'), 0);
    let n = 0;
    for (let now = 0; now < 4; now += 0.025) n += s.advance(now, now + 0.12).hits.length;
    // 4.12 s of 8 kicks per bar at 100 bpm (2.4 s per bar)
    expect(n).toBe(Math.ceil(4.12 / (stepLen(100) * 2)));
  });

  it('switches mood on the next beat from the top of the new loop, and stops there for null', () => {
    const s = new BeatSequencer();
    s.set(g(120), 0);
    s.advance(0, 0.3); // steps 0-2 booked; the next beat is step 4 at 0.5 s
    const b = g(120, 'x...x...........');
    s.set(b, 0.3);
    expect(s.current).not.toBe(b);
    const t = s.advance(0.3, 1.1);
    expect(s.current).toBe(b);
    expect(t.hits.map((h) => h.time)).toEqual([0.5, 1.0]); // b's step 0 and step 4
    expect(t.switchAt).toBe(0.5);
    s.set(null, 1.1);
    s.advance(1.1, 1.6);
    expect(s.current).toBeNull();
    expect(s.advance(1.6, 4).hits).toHaveLength(0);
  });

  it('rejoins the beat after the page slept instead of firing a backlog', () => {
    const s = new BeatSequencer();
    s.set(g(120, 'xxxxxxxxxxxxxxxx'), 0);
    s.advance(0, 0.1);
    const t = s.advance(30, 30.12);
    expect(t.hits.length).toBeLessThanOrEqual(2);
    expect(t.hits.every((h) => h.time >= 30)).toBe(true);
  });

  it('applies swing to the off sixteenths only', () => {
    const s = new BeatSequencer();
    s.set({ ...g(120, 'xx..............'), swing: 0.2 }, 0);
    const t = s.advance(0, 0.3);
    expect(t.hits[0].time).toBe(0);
    expect(t.hits[1].time).toBeCloseTo(0.125 * 1.2);
  });

  it('noteHz follows equal temperament', () => {
    expect(noteHz(55, 12)).toBeCloseTo(110);
    expect(noteHz(110, -12)).toBeCloseTo(55);
  });
});

describe('music content', () => {
  it('every lane of every groove is a full 16-step bar', () => {
    for (const [name, gr] of Object.entries(GROOVES)) {
      for (const bar of gr.bars) {
        for (const lane of ['kick', 'snare', 'hat', 'open', 'click'] as const) {
          expect(bar[lane], `${name}.${lane}`).toMatch(/^[xo.]{16}$/);
        }
        expect(bar.bass, `${name}.bass`).toHaveLength(16);
        if (bar.lead) expect(bar.lead, `${name}.lead`).toHaveLength(16);
        for (const v of [...bar.bass, ...(bar.lead ?? [])]) expect(v === '.' || v === '-' || Number.isFinite(v)).toBe(true);
      }
      expect(gr.bpm).toBeGreaterThan(60);
      expect(gr.swing).toBeGreaterThanOrEqual(0);
      expect(gr.swing).toBeLessThanOrEqual(0.5);
    }
  });
});

describe('spokenLine', () => {
  it('drops stage directions and tidies the text', () => {
    expect(spokenLine('*puffs cigar* An F-rank Gunslinger.')).toEqual({ text: 'An F-rank Gunslinger.', thought: false });
    expect(spokenLine("*sweetly* Don't be sad, Jin.")?.text).toBe("Don't be sad, Jin.");
  });
  it('marks a whole-line parenthesis as a thought', () => {
    expect(spokenLine('(My parents died saving his life.)')).toEqual({ text: 'My parents died saving his life.', thought: true });
    expect(spokenLine('I said (quietly) no.')?.thought).toBe(false);
  });
  it('returns null when nothing speakable is left', () => {
    expect(spokenLine('*silence*')).toBeNull();
    expect(spokenLine('...')).toBeNull();
    expect(spokenLine('   ')).toBeNull();
  });
  it('baseSpeaker strips a (radio) tag', () => {
    expect(baseSpeaker('Celeste (radio)')).toBe('Celeste');
    expect(baseSpeaker('Jin')).toBe('Jin');
  });
});

describe('castVoices', () => {
  const voices = [
    { name: 'Google UK English Male', lang: 'en-GB' },
    { name: 'Google UK English Female', lang: 'en-GB' },
    { name: 'Microsoft Zira - English (United States)', lang: 'en-US', local: true },
    { name: 'Microsoft David - English (United States)', lang: 'en-US', local: true },
    { name: 'Google Deutsch', lang: 'de-DE' },
    { name: 'Bad News', lang: 'en-US' },
  ];
  it('guesses sex from common voice names', () => {
    expect(voiceSex(voices[0])).toBe('m');
    expect(voiceSex(voices[1])).toBe('f');
    expect(voiceSex(voices[2])).toBe('f');
    expect(voiceSex(voices[3])).toBe('m');
  });
  it('skips non-English and novelty voices', () => {
    expect(voiceScore(voices[4])).toBeLessThan(100);
    expect(voiceScore(voices[5])).toBeLessThan(100);
  });
  it('gives men male voices, women female voices, and spreads them', () => {
    const m = castVoices(voices, [['Jin', CAST_VOICES.Jin], ['Celeste', CAST_VOICES.Celeste], ['Uncle Harlow', CAST_VOICES['Uncle Harlow']], ['Aunt Vera', CAST_VOICES['Aunt Vera']]]);
    expect([0, 3]).toContain(m.get('Jin'));
    expect([1, 2]).toContain(m.get('Celeste'));
    expect(m.get('Uncle Harlow')).not.toBe(m.get('Jin'));
    expect(m.get('Aunt Vera')).not.toBe(m.get('Celeste'));
    for (const i of m.values()) expect([4, 5]).not.toContain(i);
  });
  it('falls back to any voice when a sex is missing, and to nothing without English voices', () => {
    const one = castVoices([{ name: 'Fred', lang: 'en-US' }], [['Celeste', CAST_VOICES.Celeste]]);
    expect(one.get('Celeste')).toBe(0);
    expect(castVoices([{ name: 'Google Deutsch', lang: 'de-DE' }], [['Jin', CAST_VOICES.Jin]]).size).toBe(0);
    expect(castVoices([], [['Jin', CAST_VOICES.Jin]]).size).toBe(0);
  });
});

describe('AudioPrefs', () => {
  const mem = () => { const m = new Map<string, string>(); return { get: (k: string) => m.get(k) ?? null, set: (k: string, v: string) => { m.set(k, v); }, m }; };
  it('defaults to everything on and persists toggles', () => {
    const st = mem();
    const p = new AudioPrefs(st);
    expect(p.all()).toEqual({ music: true, sfx: true, voice: true });
    let seen = 0;
    p.onChange(() => seen++);
    expect(p.toggle('music')).toBe(false);
    p.set('music', false); // no change, no event
    expect(seen).toBe(1);
    expect(new AudioPrefs(st).get('music')).toBe(false);
  });
  it('survives bad stored data and a missing store', () => {
    const st = mem(); st.set('infinite-ammo.audio', '{nope');
    expect(new AudioPrefs(st).get('voice')).toBe(true);
    st.set('infinite-ammo.audio', JSON.stringify({ voice: 'yes', sfx: false }));
    expect(new AudioPrefs(st).all()).toEqual({ music: true, sfx: false, voice: true });
    const p = new AudioPrefs(null);
    p.toggle('sfx');
    expect(p.get('sfx')).toBe(false);
  });
});

describe('cast coverage', () => {
  it('every named speaker in both editions has a voice profile', () => {
    const names = new Set<string>();
    for (const v of Object.values(S)) if (Array.isArray(v)) for (const p of v as { who?: string }[]) if (p?.who) names.add(p.who);
    for (const m of acts.matchAll(/(?:who: |say\()'([^']+)'/g)) names.add(m[1]);
    const walk = (beats: unknown[]): void => {
      for (const b of beats as Record<string, unknown>[]) {
        if (typeof b.who === 'string') names.add(b.who);
        for (const k of ['yes', 'no', 'fail']) if (Array.isArray(b[k])) walk(b[k] as unknown[]);
      }
    };
    for (const c of CHAPTERS) walk(c.beats);
    expect(names.size).toBeGreaterThan(30);
    const missing = [...names].filter((n) => !CAST_VOICES[n] && !CAST_VOICES[baseSpeaker(n)]);
    expect(missing).toEqual([]);
  });
});

describe('BeatSequencer edge cases', () => {
  it('setting the current groove again cancels a pending switch', () => {
    const s = new BeatSequencer();
    const a = g(120); const b = g(120, '..x.............');
    s.set(a, 0); s.advance(0, 0.3);
    s.set(b, 0.3); s.set(a, 0.3);
    const t = s.advance(0.3, 2.5);
    expect(s.current).toBe(a);
    expect(t.switchAt).toBeUndefined(); // no restart of the loop
    expect(s.position).toEqual({ bar: 1, step: 4 });
  });
  it('a stall still applies the pending groove on the next beat', () => {
    const s = new BeatSequencer();
    const a = g(120); const b = g(120, 'x.x.x.x.x.x.x.x.');
    s.set(a, 0); s.advance(0, 0.1);
    s.set(b, 0.1);
    const t = s.advance(5.1, 5.3); // 5 s asleep: 2.5 bars
    expect(t.hits.every((h) => h.time >= 5.1 - 0.02)).toBe(true);
    s.advance(5.3, 5.9); // at least one beat later
    expect(s.current).toBe(b);
  });
  it('drops a step that is already late instead of cramming it', () => {
    const s = new BeatSequencer();
    s.set(g(120, 'xxxxxxxxxxxxxxxx'), 0);
    s.advance(0, 0.05); // books step 0
    const t = s.advance(0.2, 0.3); // steps at 0.125 (late) and 0.25
    expect(t.hits.map((h) => h.time)).toEqual([0.25]);
  });
});

describe('Voice', () => {
  const setup = (voices: { name: string; lang: string; localService?: boolean }[]) => {
    const spoken: { text: string; onend?: () => void }[] = [];
    let cancels = 0;
    const engine = { speak: (u: { text: string }) => { spoken.push(u); }, cancel: () => { cancels++; }, getVoices: () => voices as unknown as SpeechSynthesisVoice[], onvoiceschanged: null };
    const ducks: boolean[] = [];
    const synth = { duck: (on: boolean) => ducks.push(on), ctx: null, group: () => null } as unknown as ConstructorParameters<typeof Voice>[0];
    const prefs = new AudioPrefs(null);
    const v = new Voice(synth, prefs, engine as never, (t) => ({ text: t } as unknown as SpeechSynthesisUtterance));
    return { v, spoken, ducks, prefs, cancels: () => cancels };
  };
  it('speaks the cleaned line in the speaker\'s voice and ducks the music until it ends', () => {
    const { v, spoken, ducks } = setup([{ name: 'Google UK English Female', lang: 'en-GB' }, { name: 'Google UK English Male', lang: 'en-GB' }]);
    v.say('Celeste', '*sweetly* Hello, Jin.');
    expect(spoken).toHaveLength(1);
    const u = spoken[0] as unknown as SpeechSynthesisUtterance;
    expect(u.text).toBe('Hello, Jin.');
    expect(u.voice?.name).toBe('Google UK English Female');
    expect(v.busy()).toBe(true);
    expect(ducks).toContain(true);
    u.onend!(new Event('end') as SpeechSynthesisEvent);
    expect(v.busy()).toBe(false);
    expect(ducks.at(-1)).toBe(false);
  });
  it('a stale end event from a cut-off line does not end the new one', () => {
    const { v, spoken, cancels } = setup([{ name: 'Daniel', lang: 'en-GB' }]);
    v.say('Jin', 'One.');
    const first = spoken[0] as unknown as SpeechSynthesisUtterance;
    v.say('Jin', 'Two.'); // deferred speak after cancel
    expect(cancels()).toBeGreaterThan(0);
    first.onend!(new Event('end') as SpeechSynthesisEvent);
    expect(v.busy()).toBe(true);
  });
  it('says nothing with voices switched off, and falls back to blips without voices', () => {
    const a = setup([{ name: 'Daniel', lang: 'en-GB' }]);
    a.prefs.set('voice', false);
    a.v.say('Jin', 'Hi.');
    expect(a.spoken).toHaveLength(0);
    expect(a.v.stats.mode).toBe('off');
    const b = setup([]);
    b.v.say('Jin', 'Hi there.');
    expect(b.spoken).toHaveLength(0);
    expect(b.v.stats.mode).toBe('blip');
  });
});

describe('voice casting details', () => {
  it('the lead keeps a voice to himself, and an echo shares it', () => {
    const voices = [{ name: 'Daniel', lang: 'en-GB' }, { name: 'Alex', lang: 'en-US' }, { name: 'Samantha', lang: 'en-US' }];
    const m = castVoices(voices, Object.entries(CAST_VOICES));
    const jin = m.get('Jin');
    for (const [who, i] of m) if (who !== 'Jin' && who !== 'Echo of Jin') expect(i, who).not.toBe(jin);
    expect(m.get('Echo of Jin')).toBe(jin);
  });
  it('drops a leading stage direction in parentheses', () => {
    expect(spokenLine('(far away) ...nobody survives that.')?.text).toBe('nobody survives that.');
    expect(spokenLine('(far away)')).toEqual({ text: 'far away', thought: true });
  });
});

describe('Voice timers', () => {
  const make = () => {
    const spoken: { text: string }[] = []; let cancels = 0;
    const engine = { speak: (u: { text: string }) => { spoken.push(u); }, cancel: () => { cancels++; }, getVoices: () => [{ name: 'Daniel', lang: 'en-GB' }] as unknown as SpeechSynthesisVoice[], onvoiceschanged: null };
    const ducks: boolean[] = [];
    const synth = { duck: (on: boolean) => ducks.push(on), ctx: null, group: () => null } as unknown as ConstructorParameters<typeof Voice>[0];
    const v = new Voice(synth, new AudioPrefs(null), engine as never, (t) => ({ text: t } as unknown as SpeechSynthesisUtterance));
    return { v, spoken, ducks, cancels: () => cancels };
  };
  it('defers the speak after a cancel, and a stop inside the gap drops it', () => {
    vi.useFakeTimers();
    const { v, spoken } = make();
    v.say('Jin', 'One.');
    expect(spoken).toHaveLength(1);
    v.say('Jin', 'Two.');
    expect(spoken).toHaveLength(1);
    vi.advanceTimersByTime(70);
    expect(spoken.map((u) => u.text)).toEqual(['One.', 'Two.']);
    v.say('Jin', 'Three.'); v.stop();
    vi.advanceTimersByTime(100);
    expect(spoken).toHaveLength(2);
    vi.useRealTimers();
  });
  it('the watchdog un-ducks the music when the engine never reports the end', () => {
    vi.useFakeTimers();
    const { v, ducks, cancels } = make();
    v.say('Jin', 'A line that never ends in this engine.');
    expect(ducks.at(-1)).toBe(true);
    vi.advanceTimersByTime(20000);
    expect(ducks.at(-1)).toBe(false);
    expect(cancels()).toBeGreaterThan(0);
    vi.useRealTimers();
  });
});
