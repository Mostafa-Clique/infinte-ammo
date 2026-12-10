import { describe, it, expect, vi } from 'vitest';
import { fnv1a, voiceKey, voiceKeySource } from '../src/systems/VoiceLines';
import { collectLines, literal, sourceLines, unrecordable } from '../tools/vo/collect';
import { AUDIO } from '../src/config/balance';
import { ClipBank } from '../src/audio/clips';
import { Voice } from '../src/audio/voice';
import { AudioPrefs } from '../src/systems/AudioPrefs';
import manifest from '../public/vo/manifest.json';
import recorded from '../tools/vo/lines.json';

describe('voice keys', () => {
  it('FNV-1a matches the reference vectors', () => {
    expect(fnv1a('')).toBe('811c9dc5');
    expect(fnv1a('a')).toBe('e40c292c');
    expect(fnv1a('foobar')).toBe('bf9cf968');
  });
  it('ignores stage directions and spacing, keeps speaker and thought', () => {
    expect(voiceKey('Celeste', '*sweetly*  Hi,   Jin.')).toBe(voiceKey('Celeste', 'Hi, Jin.'));
    expect(voiceKeySource('Celeste (radio)', 'Hi, Jin.')).toBe('Celeste|(r) Hi, Jin.');
    expect(voiceKey('Celeste (far)', 'Hi, Jin.')).toBe(voiceKey('Celeste', 'Hi, Jin.'));
    expect(voiceKey('Jin', 'Hi.')).not.toBe(voiceKey('Celeste', 'Hi.'));
    expect(voiceKeySource('Jin', '(Quiet.)')).toBe('Jin|(t) Quiet.');
    expect(voiceKey('Jin', '*silence*')).toBeNull();
  });
});

describe('recordings are in sync with the script', () => {
  const lines = collectLines();
  it('finds the lines of both editions', () => {
    expect(lines.length).toBeGreaterThan(200);
    expect(lines.some((l) => l.from.some((f) => f.startsWith('vr.')))).toBe(true);
    expect(lines.some((l) => l.from.includes('acts.cut'))).toBe(true);
    expect(lines.some((l) => l.from.includes('acts.say'))).toBe(true);
    expect(lines.some((l) => l.from.includes('ActScene.say'))).toBe(true);
    for (const f of ['script.PASSIVE_LINES', 'script.HUNT_LINES', 'script.KILL_LINES']) expect(lines.some((l) => l.from.includes(f))).toBe(true);
  });
  it('reads dialogue out of scene code: constants in templates, both sides of a choice, voice text', () => {
    expect(literal('`${TRIAL1.targets} OF ${TRIAL1.targets}.`')).toBe('40 OF 40.');
    expect(literal('`${hits} OF 40`')).toBeNull();
    const src = `s.say('Jin', a.has('x') ? 'Too hot.' : 'Cool.', 2.5);\n s.cut([{ who: 'Boss', text: \`\${n} SECONDS.\`, voice: 'ACCEPTABLE.' },
      { who: 'Jin', text: run.owned.includes('gun') ? '(Gun.)' : '(No gun.)', focus: p }, { who: 'Jin', text: line }]);\n s.say('Raven', 'Only... RIPPLED it?!');`;
    expect(sourceLines(src).map((l) => [l.who, l.text])).toEqual([['Boss', 'ACCEPTABLE.'], ['Jin', '(Gun.)'], ['Jin', '(No gun.)'], ['Jin', null], ['Jin', 'Too hot.'], ['Jin', 'Cool.'], ['Raven', 'Only... RIPPLED it?!']]);
  });
  it('no line in the act scenes has live numbers without a recorded voice text', () => {
    expect(unrecordable()).toEqual([]);
  });
  it('cutscene and caption recordings end before the line hold gives up on them', () => {
    const clips = (manifest as { clips: Record<string, { f: string; d: number }> }).clips;
    const long = lines.filter((l) => l.from.some((f) => /\.(cut|say)$|_LINES$/.test(f)) && (clips[l.key]?.d ?? 0) > AUDIO.lineHoldMax - 1)
      .map((l) => `${l.who}: ${l.text} (${clips[l.key].d} s)`);
    expect(long).toEqual([]);
  });
  it('every scripted line has a recording (run tools/vo/extract.sh then tools/vo/render_all.py)', () => {
    const clips = (manifest as { clips: Record<string, { f: string; d: number }> }).clips;
    const missing = lines.filter((l) => !clips[l.key]).map((l) => `${l.who}: ${l.text}`);
    expect(missing).toEqual([]);
    expect((recorded as { key: string }[]).map((l) => l.key).sort()).toEqual(lines.map((l) => l.key).sort());
    for (const c of Object.values(clips)) { expect(c.f).toMatch(/^[0-9a-f]{8}\.[0-9a-f]{6}\.m4a$/); expect(c.d).toBeGreaterThan(0.3); }
  });
});

const fakeFetch = (files: Record<string, unknown>) => vi.fn(async (url: string) => {
  const name = String(url).split('/').pop()!;
  if (!(name in files)) return { ok: false, status: 404 } as Response;
  const v = files[name];
  return { ok: true, status: 200, json: async () => v, arrayBuffer: async () => new ArrayBuffer(8) } as unknown as Response;
});

describe('ClipBank', () => {
  it('loads the manifest, fetches each clip once and decodes on demand', async () => {
    const f = fakeFetch({ 'manifest.json': { v: 1, clips: { abcd1234: { f: 'abcd1234.000000.m4a', d: 2 } } }, 'abcd1234.000000.m4a': 1 });
    const bank = new ClipBank('vo/', f as unknown as typeof fetch);
    await bank.load();
    expect(bank.has('abcd1234')).toBe(true);
    expect(bank.has('nope')).toBe(false);
    bank.prefetch('abcd1234'); bank.prefetch('abcd1234');
    const ctx = { decodeAudioData: vi.fn(async () => ({ duration: 2 }) as AudioBuffer) } as unknown as BaseAudioContext;
    const a = await bank.get('abcd1234', ctx);
    const b = await bank.get('abcd1234', ctx);
    expect(a).toBe(b);
    expect(f).toHaveBeenCalledTimes(2); // manifest + one clip
    expect((ctx.decodeAudioData as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(1);
  });
  const clipFiles = (n: number, d = 30) => {
    const clips: Record<string, { f: string; d: number }> = {};
    const files: Record<string, unknown> = { 'manifest.json': { v: 1, clips } };
    for (let i = 0; i < n; i++) { const k = `k${i}`; clips[k] = { f: `${k}.m4a`, d }; files[`${k}.m4a`] = 1; }
    return files;
  };
  const decoder = () => ({ decodeAudioData: vi.fn(async () => ({ duration: 1 }) as AudioBuffer) }) as unknown as BaseAudioContext;
  it('keeps about two minutes of decoded audio and drops downloaded bytes once decoded', async () => {
    const bank = new ClipBank('vo/', fakeFetch(clipFiles(8)) as unknown as typeof fetch);
    await bank.load();
    const ctx = decoder();
    for (let i = 0; i < 8; i++) await bank.get(`k${i}`, ctx);
    expect(bank.held.bytes).toBe(0);
    expect(bank.held.seconds).toBeLessThanOrEqual(AUDIO.clipCacheSeconds);
    expect(bank.held.decoded).toBe(Math.floor(AUDIO.clipCacheSeconds / 30));
    await bank.get('k7', ctx); // still held: no new decode
    expect((ctx.decodeAudioData as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(8);
    await bank.get('k0', ctx); // dropped: fetched and decoded again
    expect((ctx.decodeAudioData as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(9);
  });
  it('a clip that failed to download is tried again next time', async () => {
    const files = clipFiles(1);
    const f = fakeFetch(files);
    const bank = new ClipBank('vo/', f as unknown as typeof fetch);
    await bank.load();
    delete files['k0.m4a'];
    expect(await bank.get('k0', decoder())).toBeNull();
    files['k0.m4a'] = 1;
    expect(await bank.get('k0', decoder())).not.toBeNull();
  });
  it('a manifest that failed to load is tried again', async () => {
    const files: Record<string, unknown> = {};
    const bank = new ClipBank('vo/', fakeFetch(files) as unknown as typeof fetch);
    await bank.load();
    expect(bank.ready).toBe(false);
    Object.assign(files, clipFiles(1));
    await bank.load();
    expect(bank.ready).toBe(true);
  });
  it('a missing manifest or clip gives null, not an error', async () => {
    const bank = new ClipBank('vo/', fakeFetch({}) as unknown as typeof fetch);
    await bank.load();
    expect(bank.ready).toBe(false);
    const bank2 = new ClipBank('vo/', fakeFetch({ 'manifest.json': { v: 1, clips: { k: { f: 'gone.m4a', d: 1 } } } }) as unknown as typeof fetch);
    await bank2.load();
    expect(await bank2.get('k', {} as BaseAudioContext)).toBeNull();
  });
});

describe('Voice with recordings', () => {
  const setup = async (clipOk = true, opts: { delay?: number; ready?: boolean; load?: boolean } = {}) => {
    const key = voiceKey('Jin', 'Hello there.')!;
    const files: Record<string, unknown> = { 'manifest.json': { v: 1, clips: { [key]: { f: `${key}.000000.m4a`, d: 1 } } } };
    if (clipOk) files[`${key}.000000.m4a`] = 1;
    const fetcher = fakeFetch(files);
    const bank = new ClipBank('vo/', fetcher as unknown as typeof fetch);
    if (opts.load !== false) await bank.load();
    const started: unknown[] = [];
    let src: { onended: null | (() => void) } | null = null;
    const ctx = {
      currentTime: 0, state: 'running',
      decodeAudioData: async () => { if (opts.delay) await new Promise((r) => setTimeout(r, opts.delay)); return { duration: 1 }; },
      createBufferSource: () => { src = { buffer: null, connect() {}, start() { started.push(1); }, stop() {}, onended: null } as never; return src; },
    };
    const gain = { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} }, disconnect() {} };
    const ducks: boolean[] = [];
    const synth = { ctx, ready: opts.ready ?? true, duck: (on: boolean) => ducks.push(on), group: () => gain } as never;
    const spoken: string[] = [];
    const engine = { speak: (u: { text: string }) => spoken.push(u.text), cancel() {}, getVoices: () => [{ name: 'Daniel', lang: 'en-GB' }], onvoiceschanged: null };
    const v = new Voice(synth, new AudioPrefs(null), engine as never, (t) => ({ text: t }) as never);
    v.bank = bank;
    const prefs = (v as unknown as { prefs: AudioPrefs }).prefs;
    return { v, started, spoken, ducks, fetcher, bank, prefs, end: () => src!.onended!() };
  };
  const tick = (ms = 10) => new Promise((r) => setTimeout(r, ms));
  it('a line cut off while its clip loads is never played; the next line plays alone', async () => {
    const { v, started, spoken } = await setup(true, { delay: 30 });
    v.say('Jin', 'Hello there.');
    v.stop();
    await tick(60);
    expect(started).toHaveLength(0);
    v.say('Jin', 'Hello there.');
    v.say('Jin', 'Hello there.');
    await tick(60);
    expect(started).toHaveLength(1);
    expect(spoken).toHaveLength(0);
  });
  it('a clip that loads too slowly is spoken by the browser instead, and not played late', async () => {
    const { v, started, spoken } = await setup(true, { delay: AUDIO.clipWait * 1000 + 200 });
    v.say('Jin', 'Hello there.');
    await tick(AUDIO.clipWait * 1000 + 50);
    expect(spoken).toEqual(['Hello there.']);
    expect(v.stats.late).toBe(1);
    await tick(300);
    expect(started).toHaveLength(0);
  });
  it('a suspended audio context uses speech rather than waiting in silence', async () => {
    const { v, started, spoken } = await setup(true, { ready: false });
    v.say('Jin', 'Hello there.');
    await tick();
    expect(started).toHaveLength(0);
    expect(spoken).toEqual(['Hello there.']);
  });
  it('prefetch waits for the manifest, and fetches nothing with voices off', async () => {
    const a = await setup(true, { load: false });
    a.v.prefetch([{ who: 'Jin', text: 'Hello there.' }]);
    await tick();
    expect(a.fetcher).toHaveBeenCalledTimes(2); // manifest, then the clip
    const b = await setup(true);
    b.prefs.set('voice', false);
    b.fetcher.mockClear();
    b.v.prefetch([{ who: 'Jin', text: 'Hello there.' }]);
    await tick();
    expect(b.fetcher).not.toHaveBeenCalled();
  });
  it('plays the recording instead of speech, and holds until it ends', async () => {
    const { v, started, spoken, ducks, end } = await setup();
    v.say('Jin', 'Hello there.');
    expect(v.busy()).toBe(true);
    await new Promise((r) => setTimeout(r, 10));
    expect(started).toHaveLength(1);
    expect(spoken).toHaveLength(0);
    expect(v.stats.mode).toBe('clip');
    expect(ducks.at(-1)).toBe(true);
    end();
    expect(v.busy()).toBe(false);
    expect(ducks.at(-1)).toBe(false);
  });
  it('falls back to speech when the clip cannot be loaded, and for unrecorded lines', async () => {
    const a = await setup(false);
    a.v.say('Jin', 'Hello there.');
    await new Promise((r) => setTimeout(r, 10));
    expect(a.started).toHaveLength(0);
    expect(a.spoken).toEqual(['Hello there.']);
    const b = await setup();
    b.v.say('Jin', 'Thirteen corpses.');
    expect(b.spoken).toEqual(['Thirteen corpses.']);
  });
});
