// Sound for the action game: effects, beatbox music per mood and spoken dialogue, all driven from the event bus.
import { AUDIO } from '../config/balance';
import type { WeaponId } from '../config/balance';
import type { Mood } from '../config/music';
import type { EventBus, GameEvents } from '../core/events';
import { browserStore } from '../core/achieve';
import { AudioPrefs } from '../systems/AudioPrefs';
import { BeatBox } from './beatbox';
import { Synth } from './synth';
import { Voice } from './voice';
import { ClipBank } from './clips';

export const audioPrefs = new AudioPrefs(typeof window === 'undefined' ? null : browserStore());

export class GameAudio extends Synth {
  readonly music = new BeatBox(this);
  readonly voice = new Voice(this, audioPrefs);
  private lastShot = 0;
  private lastHit = 0;
  /** Play-test counters: how many of each effect actually reached the speakers. */
  readonly played: Record<string, number> = {};

  constructor() {
    super(audioPrefs);
    audioPrefs.onChange((s) => this.music.setEnabled(s.music));
    this.music.setEnabled(audioPrefs.get('music'));
  }

  protected onReady(): void { this.music.start(); }

  private count(k: string): boolean {
    if (!this.ready || !audioPrefs.get('sfx')) return false;
    this.played[k] = (this.played[k] ?? 0) + 1;
    return true;
  }

  shot(w: WeaponId): void {
    const now = this.ctx?.currentTime ?? 0;
    if (now - this.lastShot < AUDIO.shotGap || !this.count('shot')) return;
    this.lastShot = now;
    switch (w) {
      case 'pump': case 'storm':
        this.burst(0.28, 700, 1.4, 0.6); this.burst(0.06, 3000, 0.5, 1, 'highpass', 0, 'sfx', true); this.tone(110, 0.16, 0.35, 'triangle', 0.4); break;
      case 'nova':
        this.burst(0.09, 2400, 0.6, 1, 'bandpass', 0, 'sfx', true); this.tone(880, 0.09, 0.12, 'square', 0.5); break;
      case 'longwind':
        this.burst(0.5, 500, 1.6, 0.5); this.burst(0.1, 4000, 0.6, 1, 'highpass', 0, 'sfx', true); this.tone(70, 0.4, 0.4, 'sine', 0.5); break;
      case 'silver':
        this.burst(0.12, 3200, 0.5, 2, 'bandpass', 0, 'sfx', true); this.tone(1320, 0.25, 0.1, 'sine', 0.7); this.tone(660, 0.2, 0.12, 'triangle', 0.6); break;
    }
  }
  hit(vital: boolean): void {
    const now = this.ctx?.currentTime ?? 0;
    if (now - this.lastHit < AUDIO.hitGap || !this.count('hit')) return;
    this.lastHit = now;
    if (vital) { this.tone(1400, 0.12, 0.12, 'square', 1.3); this.tone(700, 0.1, 0.08, 'sine'); }
    else this.tone(330, 0.06, 0.1, 'square', 0.6);
  }
  kill(boss: boolean): void {
    if (!this.count('kill')) return;
    if (boss) { this.boom(true); this.tone(220, 1.2, 0.3, 'sawtooth', 0.25); return; }
    this.tone(260, 0.18, 0.14, 'sawtooth', 0.35); this.burst(0.16, 500, 0.4);
  }
  coin(): void { if (!this.count('coin')) return; this.tone(1568, 0.08, 0.07, 'square'); this.tone(2093, 0.16, 0.06, 'square', 1, (this.ctx?.currentTime ?? 0) + 0.07); }
  steal(): void { if (!this.count('steal')) return; const t = this.ctx!.currentTime; [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.12, 0.08, 'triangle', 1, t + i * 0.06)); }
  hurt(blocked: boolean): void {
    if (!this.count(blocked ? 'block' : 'hurt')) return;
    if (blocked) { this.tone(1800, 0.2, 0.08, 'sine', 0.9); this.burst(0.1, 5000, 0.2, 3, 'bandpass', 0, 'sfx', true); }
    else { this.tone(120, 0.3, 0.35, 'sawtooth', 0.5); this.burst(0.15, 400, 0.5); }
  }
  died(): void { if (!this.count('died')) return; this.tone(196, 1.4, 0.3, 'sawtooth', 0.3); this.tone(98, 1.6, 0.3, 'sine', 0.5); }
  boom(big: boolean): void { if (!this.count('boom')) return; this.burst(big ? 1.2 : 0.7, 110, big ? 3 : 2, 0.5); this.tone(55, big ? 1 : 0.6, 0.5, 'sine', 0.5); }
  dash(): void { if (!this.count('dash')) return; this.burst(0.22, 1200, 0.5, 0.7, 'bandpass', 0, 'sfx', true); }
  fanfare(kind: 'level' | 'passive' | 'clear' | 'achievement'): void {
    if (!this.count(kind)) return;
    const t = this.ctx!.currentTime;
    const notes = kind === 'level' ? [523, 659, 784, 1047] : kind === 'passive' ? [440, 554, 659, 880, 1109] : kind === 'clear' ? [392, 523, 659, 784, 1047] : [988, 1318];
    notes.forEach((f, i) => this.tone(f, 0.35, 0.09, 'triangle', 1, t + i * 0.09));
  }
  barrier(layers: number): void { if (!this.count('barrier')) return; this.tone(600 + layers * 60, 0.25, 0.06, 'sine', 1.4); }
  weapon(): void { if (!this.count('weapon')) return; this.burst(0.04, 2500, 0.4, 4, 'bandpass', 0, 'sfx', true); this.burst(0.05, 1500, 0.35, 4, 'bandpass', (this.ctx?.currentTime ?? 0) + 0.08, 'sfx', true); }
  ui(kind: GameEvents['ui']['kind']): void {
    if (!this.count(`ui-${kind}`)) return;
    if (kind === 'click') this.tone(660, 0.06, 0.06, 'triangle', 1.3);
    else if (kind === 'buy') this.coin();
    else if (kind === 'spin') this.tone(500 + Math.random() * 200, 0.04, 0.05, 'triangle');
    else if (kind === 'land') { this.tone(988, 0.6, 0.1); this.tone(1318, 0.9, 0.08, 'sine', 1, (this.ctx?.currentTime ?? 0) + 0.14); }
    else if (kind === 'pause') this.tone(440, 0.12, 0.06, 'sine', 0.7);
  }
}

export const audio = new GameAudio();

let wired = false;
/** Hook the game's events to sound, and unlock audio on the first gesture. */
export function wireAudio(bus: EventBus<GameEvents>): void {
  if (wired || typeof window === 'undefined') return;
  wired = true;
  audio.voice.bank = new ClipBank('vo/');
  void audio.voice.bank.load();
  const unlock = () => { audio.unlock(); audio.voice.prime(); };
  for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(ev, unlock, { capture: true });
  window.addEventListener('pagehide', () => audio.voice.stop()); // Chrome keeps speaking across navigation
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { audio.voice.stop(); void audio.ctx?.suspend().catch(() => {}); } else audio.wake();
  });

  let mood: Mood = 'silent';
  let inBoss = false;
  const setMood = (m: Mood) => { mood = m; audio.music.setMood(m === 'fight' && inBoss ? 'boss' : m); };
  bus.on('mood', (m) => { if (m.mood !== 'fight') inBoss = false; setMood(m.mood); });
  bus.on('bossBar', (b) => {
    const boss = !!b && b.hp > 0;
    if (boss === inBoss) return;
    inBoss = boss;
    if (mood === 'fight') setMood('fight');
  });
  bus.on('shot', (e) => audio.shot(e.weapon));
  bus.on('enemyDamaged', (e) => audio.hit(e.vital));
  bus.on('enemyKilled', (e) => { audio.kill(e.boss); if (e.credits > 0 && !e.boss) audio.coin(); });
  bus.on('steal', () => audio.steal());
  bus.on('playerDamaged', (d) => audio.hurt(d.blocked));
  bus.on('playerDied', () => audio.died());
  bus.on('explosion', (e) => audio.boom(e.big));
  bus.on('dash', () => audio.dash());
  bus.on('levelUp', () => audio.fanfare('level'));
  bus.on('passiveUnlocked', () => audio.fanfare('passive'));
  bus.on('actComplete', () => { audio.voice.stop(); audio.fanfare('clear'); });
  bus.on('achievement', () => audio.fanfare('achievement'));
  bus.on('barrierChanged', (b) => audio.barrier(b.layers));
  bus.on('weaponChanged', () => audio.weapon());
  bus.on('ui', (u) => audio.ui(u.kind));
  bus.on('upcoming', (ls) => audio.voice.prefetch(ls));
  bus.on('caption', (c) => audio.voice.prefetch([c]));
  bus.on('line', (l) => { if (l) audio.voice.say(l.who, l.text); else audio.voice.stop(); });
}
