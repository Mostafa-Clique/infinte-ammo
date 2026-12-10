// Collects every scripted dialogue line in both editions, with its voice key. Used by tools/vo/extract.sh
// (writes lines.json for the recorder) and by tests/vo.test.ts (checks every line has a recording).
import * as S from '../../src/config/script';
import { CHAPTERS } from '../../src/vr/chapters';
import { voiceKey, voiceKeySource } from '../../src/systems/VoiceLines';
import { spokenLine, baseSpeaker } from '../../src/systems/Speech';
import actsSrc from '../../src/scenes/acts.ts?raw';

export interface ScriptLine { key: string; src: string; who: string; base: string; text: string; spoken: string; thought: boolean; from: string[] }

export function collectLines(): ScriptLine[] {
type L = { who: string; text: string; from: string };
const out: L[] = [];
const add = (who: string | undefined, text: string, from: string) => { if (who && text) out.push({ who, text, from }); };

// Story pages, including the ones built by functions (called with a sample number; lines with the number won't match at runtime and fall back).
for (const [name, v] of Object.entries(S)) {
  const pages = typeof v === 'function' ? (v as (n: number) => S.StoryPage[])(13) : v;
  if (Array.isArray(pages)) for (const p of pages as S.StoryPage[]) if (p && typeof p === 'object' && 'text' in p) add(p.who, p.text, `script.${name}`);
}
// VR beats.
const walk = (beats: unknown[], from: string): void => {
  for (const b of beats as Record<string, unknown>[]) {
    if (b.t === 'say') add(b.who as string, b.text as string, from);
    for (const k of ['yes', 'no', 'fail']) if (Array.isArray(b[k])) walk(b[k] as unknown[], from);
  }
};
for (const c of CHAPTERS) walk(c.beats, `vr.${c.id}`);
// Act scripts (cutscenes and captions): string literals only; template strings with ${} are skipped.
const lit = String.raw`'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|\x60((?:\\.|[^\x60\\$])*)\x60`;
const unesc = (s: string) => s.replace(/\\(.)/g, '$1');
const pick = (m: RegExpMatchArray, i: number) => unesc(m[i] ?? m[i + 1] ?? m[i + 2] ?? '');
for (const m of actsSrc.matchAll(new RegExp(String.raw`who:\s*(?:${lit}),\s*text:\s*(?:${lit})`, 'g'))) add(pick(m, 1), pick(m, 4), 'acts.cut');
for (const m of actsSrc.matchAll(new RegExp(String.raw`\.say\(\s*(?:${lit}),\s*(?:${lit})`, 'g'))) add(pick(m, 1), pick(m, 4), 'acts.say');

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
