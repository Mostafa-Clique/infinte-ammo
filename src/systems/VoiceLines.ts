// Pre-recorded voice lines: how a dialogue line is keyed to its audio file. Plain TypeScript, shared by the
// build-time extractor (tools/vo) and the game. The key ignores stage directions and spacing, so a line keeps
// its recording as long as the spoken words and the speaker stay the same.
import { baseSpeaker, spokenLine } from './Speech';

/** FNV-1a 32-bit over UTF-8, as 8 hex digits. The Python renderer computes the same value from `voiceKeySource`. */
export function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(s)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

/** The exact string that is hashed: "Speaker|spoken words" ('' if nothing is spoken). Thoughts and radio (a
 *  different recording of the same words) are marked. */
export function voiceKeySource(who: string | undefined, raw: string): string {
  const line = spokenLine(raw);
  if (!line) return '';
  const name = who || 'Narrator';
  return `${baseSpeaker(name)}|${/\(radio\)/i.test(name) ? '(r) ' : ''}${line.thought ? '(t) ' : ''}${line.text}`;
}

export function voiceKey(who: string | undefined, raw: string): string | null {
  const src = voiceKeySource(who, raw);
  return src ? fnv1a(src) : null;
}

/** public/vo/manifest.json: key -> file name and duration (s). */
export interface VoiceManifest { v: number; clips: Record<string, { f: string; d: number }> }
