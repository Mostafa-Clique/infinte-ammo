// The rigged golden Cheat Wheel. Overlay: the caller pauses itself and passes onDone.
// A doughnut wheel; each slice's label runs along the radius, from the hub out to the rim.
import Phaser from 'phaser';
import { bus } from '../core/events';
import { WHEEL } from '../config/balance';
import { PASSIVES } from '../systems/Passives';
import { FONT, H, panel, text, W } from './ui';

const SHORT = ['Inf. Mag', 'Extension', 'Dmg Amp', 'Pierce', 'Life Amp', 'Gaze', 'Perception', 'Barrier', 'Warp', 'Mastery', 'Strength', 'Agility'];
const SPIN_LINES = [
  'The wheel wobbles dramatically...',
  'It slows... it slows... (it is rigged)',
  'Ding ding ding!',
];
const CX = W / 2;
const CY = 318;

export class WheelScene extends Phaser.Scene {
  private queue: number[] = [];
  private onDone: () => void = () => {};
  private ready = false;
  private total = 0;

  constructor() { super('Wheel'); }

  init(data: { queue: number[]; onDone: () => void }): void {
    this.queue = [...data.queue];
    this.total = this.queue.length;
    this.onDone = data.onDone;
  }

  create(): void {
    this.input.on('pointerdown', () => this.click());
    this.input.keyboard?.on('keydown-E', () => this.click());
    this.input.keyboard?.on('keydown-SPACE', () => this.click());
    this.input.keyboard?.on('keydown-ENTER', () => this.click());
    this.spinNext();
  }

  private spinNext(): void {
    this.children.removeAll(true);
    this.tweens.killAll();
    this.ready = false;
    const idx = this.queue.shift();
    if (idx === undefined) { this.scene.stop(); this.onDone(); return; }
    const n = PASSIVES.length;
    const { inner: RI, outer: RO } = WHEEL;
    this.add.rectangle(W / 2, H / 2, W, H, 0x05040a, 0.82);
    const done = this.total - this.queue.length;
    text(this, W / 2, 34, 'LEVEL UP!  SYSTEM, DRAW!', 36, '#f0c040', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
    if (this.total > 1) text(this, CX + 250, 100, `Spin ${done} of ${this.total}`, 16, '#aaaaaa').setOrigin(0, 0.5);

    // Glow behind the ring.
    const glow = this.add.graphics();
    for (let i = 6; i > 0; i--) glow.fillStyle(0xf0c040, 0.03 * i).fillCircle(CX, CY, RO + 8 + i * 6);
    glow.fillStyle(0x05040a, 1).fillCircle(CX, CY, RO + 4);

    // The face is painted on a plain 2D canvas (slices + labels) and spun as one image. Painting text
    // ourselves avoids glyphs being clipped when many rotated Text objects overlap in the Canvas renderer.
    const size = (RO + 12) * 2;
    if (this.textures.exists('wheel-face')) this.textures.remove('wheel-face');
    const ct = this.textures.createCanvas('wheel-face', size, size)!;
    const ctx = ct.getContext();
    ctx.translate(size / 2, size / 2);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(0, 0, RO, a0, a1, false);
      ctx.arc(0, 0, RI, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#b8861a' : '#f0c040';
      ctx.fill();
      ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(Math.cos(a0) * RI, Math.sin(a0) * RI); ctx.lineTo(Math.cos(a0) * RO, Math.sin(a0) * RO); ctx.stroke();
      // Label: starts near the hub, ends near the rim. Plain text, no letter spacing.
      const am = (a0 + a1) / 2;
      const r0 = RI + 12;
      const room = RO - r0 - 10;
      ctx.save();
      ctx.rotate(am);
      ctx.font = `bold ${WHEEL.labelSize}px ${FONT}`;
      const tw = ctx.measureText(SHORT[i]).width;
      if (tw > room) ctx.font = `bold ${Math.floor(WHEEL.labelSize * room / tw)}px ${FONT}`;
      ctx.fillStyle = '#201000';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(SHORT[i], r0, 1);
      ctx.restore();
    }
    ctx.strokeStyle = '#fff4d0';
    ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, RO, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, RI, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * (RO + 1), Math.sin(a) * (RO + 1), 4, 0, Math.PI * 2); ctx.fill();
    }
    ct.refresh();
    const spinner = this.add.image(CX, CY, 'wheel-face');

    // The hole in the middle: the System's eye.
    const hub = this.add.graphics();
    hub.fillStyle(0x0b0a14, 1).fillCircle(CX, CY, RI - 4);
    hub.lineStyle(2, 0x40e0ff, 0.6).strokeCircle(CX, CY, RI - 12);
    text(this, CX, CY - 8, 'SYSTEM', 16, '#40e0ff', { fontStyle: 'bold' }).setOrigin(0.5);
    text(this, CX, CY + 14, 'rigged', 12, '#4a8a9a').setOrigin(0.5);

    // Pointer at the top, pointing into the ring.
    this.add.triangle(CX, CY - RO - 6, 0, 0, 34, 0, 17, 34, 0xff3040).setStrokeStyle(2, 0xffffff);

    const box = this.add.graphics();
    panel(box, W / 2 - 420, 548, 840, 160, 0.9);
    const caption = text(this, W / 2, 572, SPIN_LINES[0], 20, '#cccccc').setOrigin(0.5);
    // Land with segment idx under the pointer: rotation = -centre angle of idx.
    const centre = ((idx + 0.5) / n) * Math.PI * 2;
    const final = Math.PI * 2 * 4 - centre;
    let seg = 0;
    this.tweens.add({
      targets: spinner, rotation: final + 0.25, duration: WHEEL.spinMs, ease: 'Cubic.easeOut',
      onUpdate: () => {
        const now = Math.floor(spinner.rotation / ((Math.PI * 2) / n));
        if (now !== seg) { seg = now; bus.emit('ui', { kind: 'spin' }); }
      },
      onComplete: () => {
        caption.setText(SPIN_LINES[1]);
        this.tweens.add({
          targets: spinner, rotation: final, duration: WHEEL.settleMs, ease: 'Sine.easeInOut',
          onComplete: () => {
            caption.setText(SPIN_LINES[2]);
            bus.emit('ui', { kind: 'land' });
            const p = PASSIVES[idx];
            const win = this.add.graphics();
            win.lineStyle(5, 0x40e0ff, 1);
            const a0 = -Math.PI / 2 - Math.PI / n; const a1 = -Math.PI / 2 + Math.PI / n;
            win.beginPath(); win.arc(CX, CY, RO + 2, a0, a1, false); win.arc(CX, CY, RI - 2, a1, a0, true); win.closePath(); win.strokePath();
            this.tweens.add({ targets: win, alpha: 0.3, yoyo: true, repeat: -1, duration: 300 });
            text(this, W / 2, 612, `MYTHICAL PASSIVE: ${p.name.toUpperCase()}`, 30, '#40e0ff', { fontStyle: 'bold' }).setOrigin(0.5);
            text(this, W / 2, 652, p.blurb, 18, '#ffffff', { align: 'center', wordWrap: { width: 800 } }).setOrigin(0.5);
            text(this, W / 2, 690, this.queue.length ? 'click / E: next spin' : 'click / E: back to the fight', 14, '#888888').setOrigin(0.5);
            this.time.delayedCall(WHEEL.readLockMs, () => { this.ready = true; });
          },
        });
      },
    });
  }

  private click(): void {
    if (this.ready) this.spinNext();
  }
}
