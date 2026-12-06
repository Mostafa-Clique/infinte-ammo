import Phaser from 'phaser';
import { flow } from '../core/flow';
import { touch } from '../core/touch';
import { button, H, tex, text, W } from './ui';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0d0d14);
    for (let i = 0; i < 60; i++) {
      this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), tex(this, 'px', 0xf0c040)).setAlpha(0.15 + Math.random() * 0.3).setScale(0.3 + Math.random());
    }
    text(this, W / 2, 170, 'INFINITE AMMO', 84, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5);
    text(this, W / 2, 250, 'Everyone calls the Gunslinger trash.', 26, '#cccccc').setOrigin(0.5);
    text(this, W / 2, 285, 'He has infinite ammo, x9999 range and +9999 attack.', 22, '#999999').setOrigin(0.5);
    button(this, W / 2, 400, 'START (F-rank, officially)', () => flow.start(this));
    if (touch.enabled) {
      text(this, W / 2, 500, 'Left thumb: move.   Right thumb: drag to aim and fire, or just hold to auto-aim.', 16, '#bbbbbb').setOrigin(0.5);
      text(this, W / 2, 535, 'DASH and GUN buttons on the right.   Tap to advance dialogue.', 16, '#bbbbbb').setOrigin(0.5);
      button(this, W / 2, 610, 'Fullscreen', () => { try { if (!this.scale.isFullscreen) this.scale.startFullscreen(); } catch { /* the frame may refuse */ } }, 240);
    } else {
      text(this, W / 2, 520, 'WASD move   Mouse aim   Hold left click fire   Space dash   1-4 weapons   E / click advance', 16, '#888888').setOrigin(0.5);
    }
    text(this, W / 2, 680, 'A silly single-player prototype. No goblins were paid fairly.', 14, '#555555').setOrigin(0.5);
  }
}
