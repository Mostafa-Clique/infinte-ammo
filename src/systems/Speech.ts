// Speech helpers. Plain TypeScript: what to say for a line, and which browser voice each speaker gets.
import type { VoiceProfile } from '../config/voices';

export interface SpokenLine { text: string; thought: boolean }

/**
 * The words to speak for a dialogue line: stage directions in *asterisks* and [brackets] are dropped,
 * a line that is all (parentheses) is a thought, and leftover markup is tidied. Returns null if nothing is left.
 */
export function spokenLine(raw: string): SpokenLine | null {
  let s = raw.trim();
  const thought = /^\(.*\)$/s.test(s);
  if (thought) s = s.slice(1, -1);
  s = s.replace(/\*[^*]*\*/g, ' ').replace(/\[[^\]]*\]/g, ' ');
  if (!thought) s = s.replace(/^\s*\([^)]*\)\s*/, ''); // "(far away) ...nobody survives": a stage direction
  s = s.replace(/[*_~`#>|]/g, ' ').replace(/\.{3,}/g, '...').replace(/\s+/g, ' ').trim();
  s = s.replace(/^[,.;:!?-]+\s*/, '');
  if (!/[\p{L}\p{N}]/u.test(s)) return null;
  return { text: s, thought };
}

/** The speaker's base name: "Celeste (radio)" speaks as Celeste. */
export function baseSpeaker(who: string): string { return who.replace(/\s*\(.*\)\s*$/, '').trim(); }

export interface VoiceInfo { name: string; lang: string; local?: boolean }

const FEMALE = /\b(female|woman|samantha|victoria|karen|moira|tessa|fiona|serena|allison|ava|susan|zira|hazel|libby|sonia|aria|jenny|michelle|emma|olivia|amy|joanna|kendra|kimberly|salli|ivy|nicky|google uk english female|google us english)\b/i;
const MALE = /\b(male|man|daniel|alex|fred|tom|aaron|arthur|oliver|gordon|rishi|david|mark|george|ryan|guy|eric|christopher|brian|joey|justin|matthew|google uk english male)\b/i;

/** Guess a voice's sex from its name. Many browsers do not say, so this is best effort. */
export function voiceSex(v: VoiceInfo): 'm' | 'f' | '?' {
  const n = v.name.toLowerCase();
  if (/\bfemale\b/.test(n)) return 'f';
  if (/\bmale\b/.test(n)) return 'm';
  if (FEMALE.test(n)) return 'f';
  if (MALE.test(n)) return 'm';
  return '?';
}

/** Higher is better: English first, then natural or neural voices, then on-device ones. */
export function voiceScore(v: VoiceInfo): number {
  let s = 0;
  if (/^en[-_]?/i.test(v.lang)) s += 100;
  if (/^en[-_](US|GB)/i.test(v.lang)) s += 10;
  if (/natural|neural|enhanced|premium|online/i.test(v.name)) s += 20;
  if (/google/i.test(v.name)) s += 8;
  if (v.local) s += 2;
  if (/novelty|whisper|bells|bad news|bahh|boing|bubbles|cellos|zarvox|trinoids|organ|hysterical|jester|wobble|superstar|albert|ralph|junior|kathy|grandma|grandpa|rocko|shelley|flo|eddy|reed|sandy/i.test(v.name)) s -= 200;
  return s;
}

/**
 * Give each speaker a voice: the best-scoring voices first, spread so that the most frequent speakers
 * get different voices where the browser has several. Deterministic for the same voice list.
 * Returns speaker -> index into `voices`, or an empty map when there are no usable voices.
 */
export function castVoices(voices: VoiceInfo[], speakers: [string, VoiceProfile][]): Map<string, number> {
  const out = new Map<string, number>();
  const usable = voices.map((v, i) => ({ v, i, score: voiceScore(v), sex: voiceSex(v) }))
    .filter((x) => x.score >= 100)
    .sort((a, b) => b.score - a.score || a.v.name.localeCompare(b.v.name));
  if (!usable.length) return out;
  const pools = {
    m: usable.filter((x) => x.sex === 'm'),
    f: usable.filter((x) => x.sex === 'f'),
    any: usable,
  };
  const turn = { m: 0, f: 0, any: 0 };
  // The first speaker (the lead) keeps their voice: others skip it while their pool has another.
  let lead = -1;
  for (const [who, p] of speakers) {
    if (p.like) continue;
    let key: 'm' | 'f' | 'any' = p.sex;
    if (key !== 'any' && !pools[key].length) key = 'any';
    const pool = pools[key];
    const others = lead >= 0 && pool.length > 1 ? pool.filter((x) => x.i !== lead) : pool;
    const pick = others[turn[key] % others.length].i;
    out.set(who, pick);
    if (lead < 0) lead = pick;
    turn[key] += 1;
  }
  for (const [who, p] of speakers) if (p.like && out.has(p.like)) out.set(who, out.get(p.like)!);
  return out;
}
