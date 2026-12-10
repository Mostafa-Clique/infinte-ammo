// Collects every scripted dialogue line in both editions, with its voice key. Used by tools/vo/extract.sh
// (writes lines.json for the recorder) and by tests/vo.test.ts (checks every line has a recording).
import * as S from '../../src/config/script';
import * as B from '../../src/config/balance';
import { CHAPTERS } from '../../src/vr/chapters';
import { voiceKey, voiceKeySource } from '../../src/systems/VoiceLines';
import { spokenLine, baseSpeaker } from '../../src/systems/Speech';
import actsSrc from '../../src/scenes/acts.ts?raw';
import actSceneSrc from '../../src/scenes/ActScene.ts?raw';

export interface ScriptLine { key: string; src: string; who: string; base: string; text: string; spoken: string; thought: boolean; from: string[] }

/** Lines in the act scripts whose words change at run time and have no `voice:` text: they use speech. */
export const DYNAMIC_OK: string[] = [];

const LIT = String.raw`'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\x60(?:\\.|[^\x60\\])*\x60`;
const unesc = (s: string) => s.replace(/\\(.)/g, '$1');

/** A string literal's value. Template parts may only name balance constants (TRIAL1.targets); else null. */
export function literal(src: string): string | null {
  const body = unesc(src.slice(1, -1));
  if (src[0] !== '`') return body;
  let ok = true;
  const out = body.replace(/\$\{([^}]*)\}/g, (_, e: string) => {
    const m = /^\s*(\w+)\.(\w+)\s*$/.exec(e);
    const v = m ? (B as unknown as Record<string, Record<string, unknown> | undefined>)[m[1]]?.[m[2]] : undefined;
    if (typeof v !== 'number' && typeof v !== 'string') { ok = false; return ''; }
    return String(v);
  });
  return ok ? out : null;
}

/** Dialogue in scene source: cutscene lines `{ who, text[, voice] }` and `.say(who, ...)` captions. */
export interface SourceLine { who: string; text: string | null; raw: string; kind: 'cut' | 'say' }
export function sourceLines(src: string): SourceLine[] {
  const out: SourceLine[] = [];
  // text is a literal or `cond ? 'a' : 'b'` (both sides are lines).
  const TEXT = String.raw`(?:${LIT}|[^,'"\x60{}])+?`;
  for (const m of src.matchAll(new RegExp(String.raw`who:\s*(${LIT}),\s*text:\s*(${TEXT})(?:,\s*voice:\s*(${LIT}))?\s*[,}]`, 'g'))) {
    const who = literal(m[1]) ?? '';
    const expr = m[2].trim();
    if (m[3]) { out.push({ who, text: literal(m[3]), raw: expr, kind: 'cut' }); continue; }
    const tern = new RegExp(String.raw`^[^?]*\?\s*(${LIT})\s*:\s*(${LIT})$`).exec(expr);
    const parts = tern ? [tern[1], tern[2]] : [expr];
    for (const x of parts) out.push({ who, text: new RegExp(`^(?:${LIT})$`).test(x) ? literal(x) : null, raw: x, kind: 'cut' });
  }
  // .say('Who', <args>): every string literal in the arguments (covers `cond ? 'a' : 'b'`); a non-literal
  // argument (a variable) is fine only when it comes from script.ts, which is collected on its own.
  for (const m of src.matchAll(new RegExp(String.raw`\.say\(\s*(${LIT}),\s*((?:${LIT}|[^;'"\x60])*?)\);`, 'g'))) {
    const who = literal(m[1]) ?? '';
    const q = m[2].replace(new RegExp(LIT, 'g'), (x) => ' '.repeat(x.length)).indexOf('?'); // a `?` outside the strings
    const args = q >= 0 ? m[2].slice(q + 1) : m[2];
    const lits = [...args.matchAll(new RegExp(LIT, 'g'))].map((x) => x[0]);
    for (const l of lits) out.push({ who, text: literal(l), raw: l, kind: 'say' });
  }
  return out;
}

export function collectLines(): ScriptLine[] {
  type L = { who: string; text: string; from: string };
  const out: L[] = [];
  const add = (who: string | undefined, text: string, from: string) => { if (who && text) out.push({ who, text, from }); };

  // Story pages, including the ones built by functions (called with a sample number: their voice text is used).
  for (const [name, v] of Object.entries(S)) {
    const pages = typeof v === 'function' ? (v as (n: number) => S.StoryPage[])(13) : v;
    if (Array.isArray(pages)) for (const p of pages as S.StoryPage[]) if (p && typeof p === 'object' && 'text' in p) add(p.who, p.voice ?? p.text, `script.${name}`);
  }
  // Jin's barks.
  for (const l of S.PASSIVE_LINES) add('Jin', l, 'script.PASSIVE_LINES');
  for (const l of S.HUNT_LINES) add('Jin', l, 'script.HUNT_LINES');
  for (const [, l] of S.KILL_LINES) add('Jin', l, 'script.KILL_LINES');
  // VR beats.
  const walk = (beats: unknown[], from: string): void => {
    for (const b of beats as Record<string, unknown>[]) {
      if (b.t === 'say') add(b.who as string, b.text as string, from);
      for (const k of ['yes', 'no', 'fail']) if (Array.isArray(b[k])) walk(b[k] as unknown[], from);
    }
  };
  for (const c of CHAPTERS) walk(c.beats, `vr.${c.id}`);
  // Act scripts and the act scene (cutscenes and captions).
  for (const [src, from] of [[actsSrc, 'acts'], [actSceneSrc, 'ActScene']] as const) {
    for (const l of sourceLines(src)) if (l.text !== null) add(l.who, l.text, `${from}.${l.kind}`);
  }

  const seen = new Map<string, ScriptLine>();
  for (const l of out) {
    const key = voiceKey(l.who, l.text);
    const sp = spokenLine(l.text);
    if (!key || !sp) continue;
    const e = seen.get(key);
    if (e) { if (!e.from.includes(l.from)) e.from.push(l.from); continue; }
    seen.set(key, { key, src: voiceKeySource(l.who, l.text), who: l.who, base: baseSpeaker(l.who), text: l.text, spoken: sp.text, thought: sp.thought, from: [l.from] });
  }
  return [...seen.values()];
}

/** Lines in scene source that cannot be recorded (live numbers, no voice text) and are not in DYNAMIC_OK. */
export function unrecordable(): string[] {
  return [actsSrc, actSceneSrc].flatMap((s) => sourceLines(s)).filter((l) => l.text === null && !DYNAMIC_OK.includes(l.raw)).map((l) => l.raw);
}
