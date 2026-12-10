// Pause overlay for acts: resume, fullscreen, save and quit. The ActScene and HUD are paused under it.
import Phaser from 'phaser';
import { touch } from '../core/touch';
import { button, H, panel, text, W } from './ui';
import { audioButtons } from './audioUi';

export interface PauseData {
  hunt: boolean;
  onResume: () => void;
  onQuit: () => void;
}

export class PauseScene extends Phaser.Scene {
  private d!: PauseData;
  private closing = false;

  constructor() { super('Pause'); }

  init(d: PauseData): void { this.d = d; this.closing = false; }

  create(): void {
    this.add.rectangle(W / 2, H / 2, W, H, 0x05040a, 0.78);
    const g = this.add.graphics();
    panel(g, W / 2 - 300, 120, 600, 470, 0.95);
    text(this, W / 2, 170, 'PAUSED', 48, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5);
    text(this, W / 2, 222, this.d.hunt ? 'Hunting Grounds: quitting keeps everything you earned.' : 'Saved at the start of this act. Quit and you continue from there.', 15, '#aaaaaa', { align: 'center', wordWrap: { width: 520 } }).setOrigin(0.5);
    button(this, W / 2, 290, 'Resume', () => this.resume(), 360);
    const fs = button(this, W / 2, 360, this.scale.isFullscreen ? 'Exit fullscreen' : 'Fullscreen', () => {
      try { this.scale.toggleFullscreen(); } catch { /* the page may refuse */ }
      this.time.delayedCall(250, () => fs.t.setText(this.scale.isFullscreen ? 'Exit fullscreen' : 'Fullscreen'));
    }, 360);
    button(this, W / 2, 430, 'Save and quit to title', () => this.quit(), 360);
    audioButtons(this, W / 2, 495, 176, 188, true);
    text(this, W / 2, 553, touch.enabled ? 'Tap Resume to keep shooting.' : 'Esc or P: resume    F: fullscreen    M: music', 15, '#888888').setOrigin(0.5);
    const kb = this.input.keyboard;
    kb?.on('keydown-ESC', () => this.resume());
    kb?.on('keydown-P', () => this.resume());
  }

  private resume(): void {
    if (this.closing) return;
    this.closing = true;
    this.scene.stop();
    this.d.onResume();
  }

  private quit(): void {
    if (this.closing) return;
    this.closing = true;
    this.scene.stop();
    this.d.onQuit();
  }
}
