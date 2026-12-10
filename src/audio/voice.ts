// Spoken dialogue. Scripted lines play their pre-recorded clip (public/vo, see tools/vo). Anything else (lines
// with live numbers, or when a clip cannot load) uses the browser's speech synthesis, one voice per speaker;
// where the browser has no speech voices either, each word gets a soft blip pitched per speaker.
import { AUDIO } from '../config/balance';
import { CAST_VOICES, DEFAULT_VOICE, type VoiceProfile } from '../config/voices';
import { baseSpeaker, castVoices, spokenLine, type VoiceInfo } from '../systems/Speech';
import type { AudioPrefs } from '../systems/AudioPrefs';
import type { Synth } from './synth';
import type { ClipBank } from './clips';
import { voiceKey } from '../systems/VoiceLines';

const profile = (who: string): VoiceProfile => CAST_VOICES[who] ?? CAST_VOICES[baseSpeaker(who)] ?? DEFAULT_VOICE;

type SpeechEngine = Pick<SpeechSynthesis, 'speak' | 'cancel' | 'getVoices'> & Partial<Pick<SpeechSynthesis, 'addEventListener' | 'onvoiceschanged'>>;
const browserSpeech = (): SpeechEngine | null => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

export class Voice {
  private voices: SpeechSynthesisVoice[] = [];
  private cast = new Map<string, number>();
  private extra = new Map<string, number>();
  /** Held so the engine does not drop the utterance (and its end event) early. */
  private current: SpeechSynthesisUtterance | null = null;
  private blipGroup: GainNode | null = null;
  private active = false;
  private token = 0;
  private until = 0;           // performance.now() ms after which busy() is false whatever the engine says
  private primed = false;
  /** Play-test record. */
  readonly stats = { lines: 0, clips: 0, late: 0, speech: 0, blips: 0, lastWho: '', lastText: '', mode: 'none' as 'none' | 'clip' | 'speech' | 'blip' | 'off' };
  private source: AudioBufferSourceNode | null = null;
  private clipGain: GainNode | null = null;
  /** Pre-recorded lines; set by the edition once it knows where public/vo is served. */
  bank: ClipBank | null = null;

  /** Set when stop() cancelled speech: the next speak waits a moment (Safari/Android drop a speak right after cancel). */
  private cancelled = false;

  constructor(private s: Synth, private prefs: AudioPrefs, private synth: SpeechEngine | null = browserSpeech(), private makeUtterance = (t: string) => new SpeechSynthesisUtterance(t)) {
    prefs.onChange((p) => { if (!p.voice) this.stop(); });
    if (this.synth) {
      this.load();
      // Older Safari's speechSynthesis is not an EventTarget: use the handler property too.
      const reload = () => this.load();
      if (this.synth.addEventListener) this.synth.addEventListener('voiceschanged', reload);
      else this.synth.onvoiceschanged = reload;
    }
  }

  private load(): void {
    if (!this.synth) return;
    this.voices = this.synth.getVoices();
    const infos: VoiceInfo[] = this.voices.map((v) => ({ name: v.name, lang: v.lang, local: v.localService }));
    this.cast = castVoices(infos, Object.entries(CAST_VOICES));
    this.extra.clear();
  }

  /** Call inside a user gesture once: iOS and some Android browsers only allow speech that started in one. */
  prime(): void {
    if (this.primed || !this.synth) return;
    this.primed = true;
    try { const u = this.makeUtterance(' '); u.volume = 0; this.synth.speak(u); } catch { /* ignore */ }
  }

  get hasSpeech(): boolean { return !!this.synth && this.voices.length > 0 && this.cast.size > 0; }

  /** True while a line is still being spoken (capped, in case the engine never reports the end). */
  busy(): boolean { return this.active && performance.now() < this.until; }

  /** Speak a line, cutting off whatever was being said. */
  say(who: string | undefined, raw: string): void {
    this.stop();
    const line = spokenLine(raw);
    if (!line) return;
    const name = who || 'Narrator';
    this.stats.lines += 1; this.stats.lastWho = name; this.stats.lastText = line.text;
    if (!this.prefs.get('voice')) { this.stats.mode = 'off'; return; }
    const token = ++this.token;
    const key = voiceKey(who, raw);
    const c = this.s.ctx;
    // Recordings need a running audio context (a suspended one would hold the story in silence).
    if (this.bank && c && this.s.ready && this.bank.has(key)) { this.playClip(key!, c, token, who, raw); return; }
    this.speak(name, line, token);
  }

  /** Download the recordings of lines that are about to be said. */
  prefetch(lines: { who?: string; text: string }[]): void {
    const bank = this.bank;
    if (!bank || !this.prefs.get('voice')) return;
    if (!bank.ready) { void bank.load().then(() => { if (bank.ready) this.prefetch(lines); }); return; }
    for (const l of lines) bank.prefetch(voiceKey(l.who, l.text));
  }

  private playClip(key: string, c: AudioContext, token: number, who: string | undefined, raw: string): void {
    this.active = true;
    // Hold while it loads and plays; if loading stalls, the hold ends anyway.
    this.until = performance.now() + (this.bank!.duration(key) + 2.5) * 1000;
    this.stats.clips += 1; this.stats.mode = 'clip';
    this.s.duck(true);
    let settled = false;
    const fallback = () => { this.stats.clips -= 1; const line = spokenLine(raw); if (line) this.speak(who || 'Narrator', line, token); else this.finish(); };
    // A slow network must not hold the story: after a short wait the browser says the line instead.
    const wait = setTimeout(() => { if (settled || token !== this.token) return; settled = true; this.stats.late += 1; fallback(); }, AUDIO.clipWait * 1000);
    void this.bank!.get(key, c).then((buf) => {
      if (settled) return;
      settled = true; clearTimeout(wait);
      if (token !== this.token) return;
      if (!buf) { fallback(); return; }
      const g = this.s.group('voice');
      if (!g) { this.finish(); return; }
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(g);
      src.onended = () => { if (token === this.token) this.finish(); };
      this.source = src; this.clipGain = g;
      this.until = performance.now() + (buf.duration + 0.5) * 1000;
      src.start();
    });
  }

  private speak(name: string, line: { text: string; thought: boolean }, token: number): void {
    if (this.synth && !this.voices.length) this.load(); // iOS often lists voices late and never says so
    const p = profile(name);
    const words = line.text.split(' ').length;
    if (this.hasSpeech) {
      const u = this.makeUtterance(line.text);
      const idx = this.voiceFor(name);
      if (idx !== undefined) u.voice = this.voices[idx];
      u.lang = u.voice?.lang ?? 'en-US';
      u.pitch = Math.max(0, Math.min(2, p.pitch));
      u.rate = Math.max(0.5, Math.min(2, p.rate * AUDIO.voiceRate * (line.thought ? 0.95 : 1)));
      u.volume = AUDIO.voiceVolume * (line.thought ? AUDIO.thoughtVolume : 1);
      const end = () => { if (token === this.token) this.finish(); };
      u.onend = end; u.onerror = end;
      this.current = u;
      this.active = true;
      this.until = performance.now() + Math.min(AUDIO.lineHoldMax, 1.2 + (words / 2.5) * 1.6 / u.rate) * 1000;
      this.s.duck(true);
      this.stats.speech += 1; this.stats.mode = 'speech';
      const engine = this.synth!;
      if (this.cancelled) setTimeout(() => { if (token === this.token) engine.speak(u); }, 60);
      else engine.speak(u);
      this.cancelled = false;
      // Watchdog: some engines never report the end (a dropped speak, Chrome's cut-off on online voices).
      // It allows far longer than the hold estimate, so slow voices are never cut off mid-line.
      const watch = Math.max(this.until - performance.now() + 250, (words * 0.5 / u.rate + 3) * 1000);
      setTimeout(() => { if (token === this.token && this.active) { try { engine.cancel(); this.cancelled = true; } catch { /* ignore */ } this.finish(); } }, watch);
      return;
    }
    // Blips: about four words a second.
    this.stats.blips += 1; this.stats.mode = 'blip';
    const c = this.s.ctx;
    if (!c) return;
    const gap = 0.24 / Math.max(0.6, p.rate);
    const n = Math.min(words, 40);
    const t0 = c.currentTime + 0.02;
    const group = this.s.group('voice');
    if (!group) return;
    this.blipGroup = group;
    for (let i = 0; i < n; i++) {
      this.s.tone(p.blip * (0.94 + Math.random() * 0.12) * (line.thought ? 0.9 : 1), 0.06, 0.03, 'sine', 1, t0 + i * gap, group);
    }
    this.active = true;
    this.until = performance.now() + (n * gap + 0.1) * 1000;
    setTimeout(() => { if (token === this.token) this.finish(); }, n * gap * 1000 + 120);
  }

  /** Speakers outside the cast list share the best voices in turn. */
  private voiceFor(who: string): number | undefined {
    const known = this.cast.get(who) ?? this.cast.get(baseSpeaker(who));
    if (known !== undefined) return known;
    if (!this.extra.has(who)) {
      const lead = this.cast.get('Jin');
      let pool = [...new Set(this.cast.values())];
      if (pool.length > 1) pool = pool.filter((i) => i !== lead);
      if (!pool.length) return undefined;
      this.extra.set(who, pool[this.extra.size % pool.length]);
    }
    return this.extra.get(who);
  }

  stop(): void {
    this.token += 1;
    if (this.current && this.synth) { try { this.synth.cancel(); this.cancelled = true; } catch { /* ignore */ } }
    if (this.blipGroup && this.s.ctx) { this.blipGroup.gain.setValueAtTime(0, this.s.ctx.currentTime); }
    if (this.source && this.clipGain && this.s.ctx) {
      // A short fade instead of a click.
      const t = this.s.ctx.currentTime;
      this.clipGain.gain.setValueAtTime(this.clipGain.gain.value, t);
      this.clipGain.gain.linearRampToValueAtTime(0, t + 0.04);
      try { this.source.stop(t + 0.05); } catch { /* already stopped */ }
    }
    this.finish();
  }

  private finish(): void {
    if (this.clipGain) { const g = this.clipGain; this.clipGain = null; this.source = null; setTimeout(() => g.disconnect(), 200); }
    if (this.blipGroup) { const g = this.blipGroup; this.blipGroup = null; setTimeout(() => g.disconnect(), 200); }
    this.active = false;
    this.current = null;
    this.until = 0;
    this.s.duck(false);
  }
}
