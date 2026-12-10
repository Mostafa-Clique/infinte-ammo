// Pre-recorded voice lines (public/vo, made by tools/vo): the manifest, plus fetched and decoded clips.
// Clips are fetched with fetch() (no Range requests), so the service worker can keep them for offline play.
import { AUDIO } from '../config/balance';
import type { VoiceManifest } from '../systems/VoiceLines';

export class ClipBank {
  private manifest: VoiceManifest | null = null;
  private loading: Promise<void> | null = null;
  /** Downloaded, not yet decoded. Dropped once decoded (the decoded clip is what is kept). */
  private bytes = new Map<string, Promise<ArrayBuffer | null>>();
  /** Decoded clips, least recently used first. */
  private decoded = new Map<string, Promise<AudioBuffer | null>>();
  /** Play-test record. */
  readonly stats = { fetched: 0, decoded: 0, failed: 0 };

  constructor(private base: string, private fetcher: typeof fetch = (...a) => fetch(...a)) {}

  /** Start loading the manifest (once; a failed load can be retried). */
  load(): Promise<void> {
    this.loading ??= this.fetcher(`${this.base}manifest.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((m: VoiceManifest | null) => { if (m && m.clips) this.manifest = m; else this.loading = null; })
      .catch(() => { this.loading = null; /* offline without a cache, or no recordings: speech fallback */ });
    return this.loading;
  }

  get ready(): boolean { return !!this.manifest; }
  has(key: string | null): boolean { return !!key && !!this.manifest?.clips[key]; }
  duration(key: string): number { return this.manifest?.clips[key]?.d ?? 0; }
  get count(): number { return this.manifest ? Object.keys(this.manifest.clips).length : 0; }
  /** Play-test record: clips held in memory. */
  get held(): { bytes: number; decoded: number; seconds: number } {
    return { bytes: this.bytes.size, decoded: this.decoded.size, seconds: this.decodedSeconds() };
  }

  /** Download a clip's bytes ahead of time (no audio context needed). */
  prefetch(key: string | null): void {
    if (!key || !this.has(key) || this.bytes.has(key) || this.decoded.has(key)) return;
    const f = this.manifest!.clips[key].f;
    this.bytes.set(key, this.fetcher(`${this.base}${f}`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); this.stats.fetched++; return r.arrayBuffer(); })
      .catch(() => { this.stats.failed++; this.bytes.delete(key); return null; }));
    // Prefetched lines that were never said (a skipped scene) do not pile up.
    while (this.bytes.size > AUDIO.clipBytesMax) this.bytes.delete(this.bytes.keys().next().value!);
  }

  /** The decoded clip, or null if it cannot be had (then the caller falls back to speech). */
  get(key: string, ctx: BaseAudioContext): Promise<AudioBuffer | null> {
    const hit = this.decoded.get(key);
    if (hit) { this.decoded.delete(key); this.decoded.set(key, hit); return hit; } // most recently used last
    this.prefetch(key);
    const bytes = this.bytes.get(key);
    if (!bytes) return Promise.resolve(null);
    const p = bytes.then((b) => (b ? ctx.decodeAudioData(b) : null))
      .then((buf) => { if (buf) this.stats.decoded++; return buf; })
      .catch(() => { this.stats.failed++; return null; })
      .then((buf) => {
        this.bytes.delete(key);
        if (!buf && this.decoded.get(key) === p) this.decoded.delete(key); // a failure is retried next time
        return buf;
      });
    this.decoded.set(key, p);
    this.trim(key);
    return p;
  }

  private decodedSeconds(): number { let s = 0; for (const k of this.decoded.keys()) s += this.duration(k); return s; }

  /** Keep at most AUDIO.clipCacheSeconds of decoded audio (and never drop the clip just asked for). */
  private trim(keep: string): void {
    let secs = this.decodedSeconds();
    for (const k of [...this.decoded.keys()]) {
      if (secs <= AUDIO.clipCacheSeconds || k === keep) break;
      secs -= this.duration(k);
      this.decoded.delete(k);
    }
  }
}
