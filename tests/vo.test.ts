import { describe, it, expect, vi } from 'vitest';
import { fnv1a, voiceKey, voiceKeySource } from '../src/systems/VoiceLines';
import { collectLines } from '../tools/vo/collect';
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
    expect(voiceKey('Celeste (radio)', 'Hi, Jin.')).toBe(voiceKey('Celeste', 'Hi, Jin.'));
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
  const setup = async (clipOk = true) => {
    const key = voiceKey('Jin', 'Hello there.')!;
    const files: Record<string, unknown> = { 'manifest.json': { v: 1, clips: { [key]: { f: `${key}.000000.m4a`, d: 1 } } } };
    if (clipOk) files[`${key}.000000.m4a`] = 1;
    const bank = new ClipBank('vo/', fakeFetch(files) as unknown as typeof fetch);
    await bank.load();
    const started: unknown[] = [];
    let src: { onended: null | (() => void) } | null = null;
    const ctx = {
      currentTime: 0, state: 'running',
      decodeAudioData: async () => ({ duration: 1 }),
      createBufferSource: () => { src = { buffer: null, connect() {}, start() { started.push(1); }, stop() {}, onended: null } as never; return src; },
    };
    const gain = { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} }, disconnect() {} };
    const ducks: boolean[] = [];
    const synth = { ctx, duck: (on: boolean) => ducks.push(on), group: () => gain } as never;
    const spoken: string[] = [];
    const engine = { speak: (u: { text: string }) => spoken.push(u.text), cancel() {}, getVoices: () => [{ name: 'Daniel', lang: 'en-GB' }], onvoiceschanged: null };
    const v = new Voice(synth, new AudioPrefs(null), engine as never, (t) => ({ text: t }) as never);
    v.bank = bank;
    return { v, started, spoken, ducks, end: () => src!.onended!() };
  };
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
