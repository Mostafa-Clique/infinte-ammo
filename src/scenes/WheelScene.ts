// The rigged golden Cheat Wheel. Overlay: the caller pauses itself and passes onDone.
import Phaser from 'phaser';
import { PASSIVES } from '../systems/Passives';
import { H, text, W } from './ui';

const SHORT = ['Inf. Mag', 'Extension', 'Dmg Amp', 'Pierce', 'Life Amp', 'Gaze', 'Perception', 'Barrier', 'Warp', 'Mastery', 'Strength', 'Agility'];
const SPIN_LINES = [
  'The wheel wobbles dramatically...',
  'It slows... it slows... (it is rigged)',
  'Ding ding ding!',
];

export class WheelScene extends Phaser.Scene {
  private queue: number[] = [];
  private onDone: () => void = () => {};
  private ready = false;

  constructor() { super('Wheel'); }

  init(data: { queue: number[]; onDone: () => void }): void {
    this.queue = [...data.queue];
    this.onDone = data.onDone;
  }

  create(): void {
    this.input.on('pointerdown', () => this.click());
    this.input.keyboard?.on('keydown-E', () => this.click());
    this.input.keyboard?.on('keydown-SPACE', () => this.click());
    this.spinNext();
  }

  private spinNext(): void {
    this.children.removeAll(true);
    this.ready = false;
    const idx = this.queue.shift();
    if (idx === undefined) { this.scene.stop(); this.onDone(); return; }
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75);
    text(this, W / 2, 50, `LEVEL UP!  SYSTEM, DRAW!`, 36, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5);
    const wheel = this.add.container(W / 2, 330);
    const g = this.add.graphics();
    const n = PASSIVES.length;
    const R = 190;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
      g.fillStyle(i % 2 ? 0xc89a20 : 0xf0c040, 1);
      g.slice(0, 0, R, a0, a1, false).fillPath();
      const am = (a0 + a1) / 2;
      const t = text(this, Math.cos(am) * R * 0.62, Math.sin(am) * R * 0.62, SHORT[i], 14, '#201000', { fontStyle: 'bold' }).setOrigin(0.5);
      t.setRotation(am + Math.PI / 2);
      wheel.add(t);
    }
    g.lineStyle(6, 0xffffff, 1).strokeCircle(0, 0, R);
    wheel.addAt(g, 0);
    this.add.triangle(W / 2, 330 - R - 18, 0, 0, 30, 0, 15, 30, 0xff3040);
    const caption = text(this, W / 2, 560, SPIN_LINES[0], 22, '#cccccc').setOrigin(0.5);
    // Land with segment idx at the top: rotation = -centre angle of idx.
    const centre = ((idx + 0.5) / n) * Math.PI * 2;
    const final = Math.PI * 2 * 4 - centre;
    this.tweens.add({
      targets: wheel, rotation: final + 0.25, duration: 1500, ease: 'Cubic.easeOut',
      onComplete: () => {
        caption.setText(SPIN_LINES[1]);
        this.tweens.add({
          targets: wheel, rotation: final, duration: 450, ease: 'Sine.easeInOut',
          onComplete: () => {
            caption.setText(SPIN_LINES[2]);
            const p = PASSIVES[idx];
            text(this, W / 2, 610, `MYTHICAL PASSIVE: ${p.name.toUpperCase()}`, 30, '#40e0ff', { fontStyle: 'bold' }).setOrigin(0.5);
            text(this, W / 2, 650, p.blurb, 20, '#ffffff').setOrigin(0.5);
            text(this, W / 2, 690, 'click / E', 14, '#777777').setOrigin(0.5);
            this.ready = true;
          },
        });
      },
    });
  }

  private click(): void {
    if (this.ready) this.spinNext();
  }
}
