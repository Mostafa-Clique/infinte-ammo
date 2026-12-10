// VR sound: the shared synth (effects, beatbox music, spoken lines) plus a per-place ambience bed.
import { Synth } from '../audio/synth';
import { BeatBox } from '../audio/beatbox';
import { Voice } from '../audio/voice';
import { ClipBank } from '../audio/clips';
import { AudioPrefs } from '../systems/AudioPrefs';
import { browserStore } from '../core/achieve';

export const vrPrefs = new AudioPrefs(typeof window === 'undefined' ? null : browserStore());

export class Sound extends Synth {
  readonly music = new BeatBox(this);
  readonly voices = new Voice(this, vrPrefs);
  private drone?: OscillatorNode;
  private droneGain?: GainNode;
  private windGain?: GainNode;
  private windFilter?: BiquadFilterNode;
  private bed = { drone: 55, wind: 0, cutoff: 400, on: false };

  constructor() {
    super(vrPrefs);
    if (typeof window !== 'undefined') { this.voices.bank = new ClipBank('../vo/'); void this.voices.bank.load(); }
    vrPrefs.onChange((s) => this.music.setEnabled(s.music));
    this.music.setEnabled(vrPrefs.get('music'));
  }

  protected onReady(): void {
    const c = this.ctx!;
    const src = c.createBufferSource();
    src.buffer = this.brown; src.loop = true;
    this.windFilter = c.createBiquadFilter(); this.windFilter.type = 'lowpass'; this.windFilter.frequency.value = 400;
    this.windGain = c.createGain(); this.windGain.gain.value = 0;
    src.connect(this.windFilter).connect(this.windGain).connect(this.buses.sfx);
    src.start();
    this.drone = c.createOscillator(); this.drone.type = 'sine'; this.drone.frequency.value = 55;
    this.droneGain = c.createGain(); this.droneGain.gain.value = 0;
    this.drone.connect(this.droneGain).connect(this.buses.sfx);
    this.drone.start();
    if (this.bed.on) this.ambience(this.bed.drone, this.bed.wind, this.bed.cutoff);
    this.music.start();
  }

  ambience(drone: number, wind: number, cutoff: number): void {
    this.bed = { drone, wind, cutoff, on: true };
    if (!this.ctx || !this.drone) return;
    const t = this.ctx.currentTime;
    this.drone.frequency.setTargetAtTime(drone, t, 1.5);
    this.droneGain!.gain.setTargetAtTime(0.1, t, 1.5);
    this.windGain!.gain.setTargetAtTime(wind * 2.0, t, 1.5);
    this.windFilter!.frequency.setTargetAtTime(cutoff, t, 1.5);
  }

  // Same loudness as before the shared buses (old master 0.7 = new master x sfx bus 0.56, so gains x1.25).
  shot(): void { this.burst(0.25, 900, 2.0, 0.7); this.tone(140, 0.15, 0.375, 'triangle', 0.4); }
  hit(): void { this.tone(320, 0.08, 0.19, 'square', 0.6); }
  kill(): void { this.tone(220, 0.35, 0.31, 'sawtooth', 0.3); this.burst(0.3, 300, 0.75); }
  boom(): void { this.burst(0.9, 120, 3.75, 0.5); this.tone(60, 0.8, 0.625, 'sine', 0.5); }
  struck(): void { this.tone(90, 0.4, 0.5, 'sawtooth', 0.6); }
  page(): void { this.tone(660, 0.12, 0.075, 'sine', 1.2); }
  ding(): void { this.tone(988, 0.6, 0.15); this.tone(1318, 0.9, 0.125, 'sine', 1, (this.ctx?.currentTime ?? 0) + 0.14); }
  chapter(): void { this.tone(110, 2.5, 0.225, 'sine', 1.0); this.tone(165, 2.5, 0.125, 'sine', 1.0); }
  spin(): void { this.tone(500 + Math.random() * 200, 0.05, 0.0625, 'triangle'); }
}
