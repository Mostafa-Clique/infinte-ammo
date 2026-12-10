// Web Audio base shared by both editions: one context, a music bus and an effects bus, and two
// building blocks (a pitched tone and a filtered noise burst) that every sound here is made from.
import { AUDIO } from '../config/balance';
import type { AudioPrefs, AudioSwitches } from '../systems/AudioPrefs';

export type Bus = 'sfx' | 'music' | 'voice';
type Dest = Bus | AudioNode;

export class Synth {
  ctx: AudioContext | null = null;
  protected master!: GainNode;
  protected buses!: Record<Bus, GainNode>;
  /** Brown-ish noise (soft, for wind, booms) and white noise (for hats and snares). */
  protected brown!: AudioBuffer;
  protected white!: AudioBuffer;
  private ducked = false;
  private wanted = false;

  constructor(protected prefs: AudioPrefs) {
    prefs.onChange((s) => this.applySwitches(s));
  }

  get ready(): boolean { return !!this.ctx && this.ctx.state === 'running'; }

  /** Create or resume the context. Browsers only allow this inside a user gesture. */
  unlock(): void {
    this.wanted = true;
    if (this.ctx) { if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch { return; }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = AUDIO.master;
    // A limiter, so a boss explosion over a full beat does not clip.
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = AUDIO.limitThreshold; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.25; lim.knee.value = 0;
    this.master.connect(lim).connect(c.destination);
    this.buses = { sfx: c.createGain(), music: c.createGain(), voice: c.createGain() };
    for (const b of Object.values(this.buses)) b.connect(this.master);
    this.applySwitches(this.prefs.all(), true);
    const len = c.sampleRate * 2;
    this.brown = c.createBuffer(1, len, c.sampleRate);
    this.white = c.createBuffer(1, len, c.sampleRate);
    const bd = this.brown.getChannelData(0); const wd = this.white.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const r = Math.random() * 2 - 1;
      last = (last + 0.02 * r) / 1.02; bd[i] = last * 3.5;
      wd[i] = r;
    }
    this.onReady();
    // iOS, and Chrome after a non-activating key, create the context suspended.
    if (c.state !== 'running') void c.resume().catch(() => {});
  }

  /** Subclasses start their loops here, once the context exists. */
  protected onReady(): void { /* override */ }

  suspend(): void { this.wanted = false; void this.ctx?.suspend().catch(() => {}); }
  /** Resume only if the player had already unlocked sound (used when a hidden tab comes back). */
  wake(): void { if (this.wanted && this.ctx && this.ctx.state !== 'running') void this.ctx.resume().catch(() => {}); }

  /** Music drops under speech. */
  duck(on: boolean): void {
    if (on === this.ducked) return;
    this.ducked = on;
    if (this.ctx) this.applySwitches(this.prefs.all());
  }

  protected applySwitches(s: AudioSwitches, instant = false): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const set = (g: GainNode, v: number) => { if (instant) g.gain.value = v; else g.gain.setTargetAtTime(v, t, AUDIO.duckTime); };
    set(this.buses.music, s.music ? AUDIO.music * (this.ducked ? AUDIO.duck : 1) : 0);
    set(this.buses.sfx, s.sfx ? AUDIO.sfx : 0);
    set(this.buses.voice, s.voice ? AUDIO.voiceBus : 0);
  }

  private dest(d: Dest): AudioNode { return typeof d === 'string' ? this.buses[d] : d; }

  /** A gain node on a bus, for a group of sounds that may need cutting off together. */
  group(bus: Bus): GainNode | null {
    if (!this.ctx) return null;
    const g = this.ctx.createGain();
    g.connect(this.buses[bus]);
    return g;
  }

  /** A pitched blip: freq Hz sliding to freq*slide over dur seconds. */
  tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', slide = 1, at = 0, bus: Dest = 'sfx'): void {
    const c = this.ctx;
    if (!c || gain <= 0) return;
    const t = Math.max(at, c.currentTime);
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(1, freq * slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(this.dest(bus)); o.start(t); o.stop(t + dur + 0.02);
  }

  /** A burst of filtered noise. */
  burst(dur: number, freq: number, gain: number, q = 1, kind: BiquadFilterType = 'bandpass', at = 0, bus: Dest = 'sfx', white = false): void {
    const c = this.ctx;
    if (!c || gain <= 0) return;
    const t = Math.max(at, c.currentTime);
    const s = c.createBufferSource(); s.buffer = white ? this.white : this.brown;
    const f = c.createBiquadFilter(); f.type = kind; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(this.dest(bus));
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02);
  }

  /** A held note with attack and release (for the bass and lead lines). */
  hum(freq: number, dur: number, gain: number, at: number, cutoff: number, type: OscillatorType = 'triangle', bus: Dest = 'music'): void {
    const c = this.ctx;
    if (!c || gain <= 0) return;
    const t = Math.max(at, c.currentTime);
    const o1 = c.createOscillator(); o1.type = type; o1.frequency.value = freq;
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2.005;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 2;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.setValueAtTime(gain, t + Math.max(0.03, dur - 0.06));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    const g2 = c.createGain(); g2.gain.value = 0.35;
    o1.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(this.dest(bus));
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
  }
}
