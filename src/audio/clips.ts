// Pre-recorded voice lines (public/vo, made by tools/vo): the manifest, plus fetched and decoded clips.
// Clips are fetched with fetch() (no Range requests), so the service worker can keep them for offline play.
import type { VoiceManifest } from '../systems/VoiceLines';

const MAX_DECODED = 48; // decoded clips kept in memory (~1 MB each at 48 kHz); older ones are dropped

export class ClipBank {
  private manifest: VoiceManifest | null = null;
  private loading: Promise<void> | null = null;
  private bytes = new Map<string, Promise<ArrayBuffer | null>>();
  private decoded = new Map<string, Promise<AudioBuffer | null>>();
  /** Play-test record. */
  readonly stats = { fetched: 0, decoded: 0, failed: 0 };

  constructor(private base: string, private fetcher: typeof fetch = (...a) => fetch(...a)) {}

  /** Start loading the manifest (once). */
  load(): Promise<void> {
    this.loading ??= this.fetcher(`${this.base}manifest.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((m: VoiceManifest | null) => { if (m && m.clips) this.manifest = m; })
      .catch(() => { /* offline without a cache, or no recordings: speech fallback */ });
    return this.loading;
  }

  get ready(): boolean { return !!this.manifest; }
  has(key: string | null): boolean { return !!key && !!this.manifest?.clips[key]; }
  duration(key: string): number { return this.manifest?.clips[key]?.d ?? 0; }
  get count(): number { return this.manifest ? Object.keys(this.manifest.clips).length : 0; }

  /** Download a clip's bytes ahead of time (no audio context needed). */
  prefetch(key: string | null): void {
    if (!key || !this.has(key) || this.bytes.has(key)) return;
    const f = this.manifest!.clips[key].f;
    this.bytes.set(key, this.fetcher(`${this.base}${f}`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); this.stats.fetched++; return r.arrayBuffer(); })
      .catch(() => { this.stats.failed++; this.bytes.delete(key); return null; }));
  }

  /** The decoded clip, or null if it cannot be had (then the caller falls back to speech). */
  get(key: string, ctx: BaseAudioContext): Promise<AudioBuffer | null> {
    const hit = this.decoded.get(key);
    if (hit) { this.decoded.delete(key); this.decoded.set(key, hit); return hit; } // most recently used last
    this.prefetch(key);
    const bytes = this.bytes.get(key);
    if (!bytes) return Promise.resolve(null);
    const p = bytes.then((b) => (b ? ctx.decodeAudioData(b.slice(0)) : null))
      .then((buf) => { if (buf) this.stats.decoded++; return buf; })
      .catch(() => { this.stats.failed++; this.decoded.delete(key); return null; });
    this.decoded.set(key, p);
    while (this.decoded.size > MAX_DECODED) this.decoded.delete(this.decoded.keys().next().value!);
    return p;
  }
}
