const VOICES: Record<string, number> = {
  Jin: 220, 'Uncle Harlow': 140, 'Aunt Vera': 260, Celeste: 330, SYSTEM: 880, Monument: 90, 'Foreman Skeeve': 160,
  'Goblin Commander': 110, 'Grave Warden': 100, 'Brax Tolle': 180, Announcer: 240,
};

// Procedural sound: a per-place ambience bed, shots, hits, page turns. No files to download.
export class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private drone?: OscillatorNode;
  private droneGain?: GainNode;
  private windGain?: GainNode;
  private windFilter?: BiquadFilterNode;
  private noise?: AudioBuffer;

  /** Must run inside a user gesture. */
  unlock(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    this.windFilter = this.ctx.createBiquadFilter(); this.windFilter.type = 'lowpass'; this.windFilter.frequency.value = 400;
    this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0;
    src.connect(this.windFilter).connect(this.windGain).connect(this.master);
    src.start();
    this.drone = this.ctx.createOscillator(); this.drone.type = 'sine'; this.drone.frequency.value = 55;
    this.droneGain = this.ctx.createGain(); this.droneGain.gain.value = 0;
    this.drone.connect(this.droneGain).connect(this.master);
    this.drone.start();
  }

  ambience(drone: number, wind: number, cutoff: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.drone!.frequency.setTargetAtTime(drone, t, 1.5);
    this.droneGain!.gain.setTargetAtTime(0.08, t, 1.5);
    this.windGain!.gain.setTargetAtTime(wind * 1.6, t, 1.5);
    this.windFilter!.frequency.setTargetAtTime(cutoff, t, 1.5);
  }

  private burst(dur: number, freq: number, gain: number, q = 1): void {
    if (!this.ctx || !this.noise) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + dur);
  }

  private tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', slide = 1): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur);
  }

  shot(): void { this.burst(0.25, 900, 1.6, 0.7); this.tone(140, 0.15, 0.3, 'triangle', 0.4); }
  hit(): void { this.tone(320, 0.08, 0.15, 'square', 0.6); }
  kill(): void { this.tone(220, 0.35, 0.25, 'sawtooth', 0.3); this.burst(0.3, 300, 0.6); }
  boom(): void { this.burst(0.9, 120, 3, 0.5); this.tone(60, 0.8, 0.5, 'sine', 0.5); }
  struck(): void { this.tone(90, 0.4, 0.4, 'sawtooth', 0.6); }
  page(): void { this.tone(660, 0.12, 0.06, 'sine', 1.2); }
  /** A soft per-word blip, pitched per speaker. */
  voice(who: string): void {
    const base = VOICES[who] ?? VOICES[who.split(' (')[0]] ?? 200;
    this.tone(base * (0.94 + Math.random() * 0.12), 0.06, 0.025, 'sine');
  }
  suspend(): void { void this.ctx?.suspend(); }
  ding(): void { this.tone(988, 0.6, 0.12); setTimeout(() => this.tone(1318, 0.9, 0.1), 140); }
  chapter(): void { this.tone(110, 2.5, 0.18, 'sine', 1.0); this.tone(165, 2.5, 0.1, 'sine', 1.0); }
  spin(): void { this.tone(500 + Math.random() * 200, 0.05, 0.05, 'triangle'); }
}
