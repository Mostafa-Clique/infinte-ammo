// In-act cutscene overlay: letterbox bars, portrait dialogue with a typewriter, or a chapter title card.
// The ActScene freezes its simulation while this runs and moves its camera from onLine.
import Phaser from 'phaser';
import { AUDIO, CINE } from '../config/balance';
import { bus } from '../core/events';
import { audio } from '../audio/game';
import { ATLAS, PORTRAIT } from '../config/art';
import { H, panel, text, W } from './ui';

export interface CineLine { who?: string; text: string; /** spoken instead of text when text has a live number */ voice?: string; focus?: { x: number; y: number }; time?: number }
export interface CineData {
  lines: CineLine[];
  card?: { title: string; sub?: string };
  onLine?: (line: CineLine, i: number) => void;
  onDone: () => void;
}

const NAME_COLORS: Record<string, string> = { Jin: '#f0c040', SYSTEM: '#40e0ff', Monument: '#e0d8b0' };

export class CineScene extends Phaser.Scene {
  private data_!: CineData;
  private i = -1;
  private shown = 0;
  private full = '';
  private lineT = 0;
  private hold = 0;
  private finished = false;
  private bars: Phaser.GameObjects.Rectangle[] = [];
  private box!: Phaser.GameObjects.Graphics;
  private portrait!: Phaser.GameObjects.Image;
  private who!: Phaser.GameObjects.Text;
  private body!: Phaser.GameObjects.Text;

  constructor() { super('Cine'); }

  init(data: CineData): void {
    this.data_ = data;
    this.i = -1;
    this.finished = false;
  }

  create(): void {
    const top = this.add.rectangle(W / 2, -CINE.bar / 2, W, CINE.bar, 0x000000);
    const bot = this.add.rectangle(W / 2, H + CINE.bar / 2, W, CINE.bar, 0x000000);
    this.bars = [top, bot];
    this.tweens.add({ targets: top, y: CINE.bar / 2, duration: 350, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: bot, y: H - CINE.bar / 2, duration: 350, ease: 'Sine.easeOut' });
    this.input.on('pointerdown', () => this.advance());
    for (const k of ['E', 'SPACE', 'ENTER']) this.input.keyboard?.on(`keydown-${k}`, () => this.advance());
    this.input.keyboard?.on('keydown-ESC', () => this.finish());

    const card = this.data_.card;
    if (card) {
      bus.emit('ui', { kind: 'land' });
      const t1 = text(this, W / 2, H / 2 - 24, card.title, 46, '#f0c040', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
      const t2 = text(this, W / 2, H / 2 + 30, card.sub ?? '', 22, '#e8e8e8', { stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setAlpha(0);
      const line = this.add.rectangle(W / 2, H / 2 + 4, 0, 2, 0xc89a3a);
      this.tweens.add({ targets: [t1, t2], alpha: 1, duration: 450, delay: 200 });
      this.tweens.add({ targets: line, width: 520, duration: 600, delay: 150, ease: 'Sine.easeOut' });
      this.time.delayedCall(CINE.cardMs, () => this.finish());
      return;
    }
    bus.emit('upcoming', this.data_.lines.map((l) => ({ who: l.who, text: l.voice ?? l.text })));
    this.box = this.add.graphics();
    this.portrait = this.add.image(0, 0, ATLAS, 'chars/hero').setScale(3.2).setVisible(false);
    this.who = text(this, 0, 0, '', 22, '#ffffff', { fontStyle: 'bold' });
    this.body = text(this, 0, 0, '', 21, '#ffffff', { wordWrap: { width: 820 }, lineSpacing: 4 });
    text(this, W - 150, H - CINE.bar - 24, 'click / E   (Esc skips)', 13, '#8a8a8a').setOrigin(1, 0.5);
    this.next();
  }

  update(_t: number, dms: number): void {
    if (this.data_.card || this.finished || this.i < 0) return;
    const dt = dms / 1000;
    this.lineT += dt;
    if (this.shown < this.full.length) {
      this.shown = Math.min(this.full.length, Math.floor(this.lineT * CINE.charsPerSec));
      this.body.setText(this.full.slice(0, this.shown));
      if (this.shown >= this.full.length) this.hold = 0;
      return;
    }
    this.hold += dt;
    const line = this.data_.lines[this.i];
    const auto = line.time ?? Math.max(CINE.minHold, this.full.length * CINE.holdPerChar);
    // A spoken line holds until the voice finishes (capped), then a short beat.
    if (audio.voice.busy() && this.lineT < AUDIO.lineHoldMax) { this.hold = Math.min(this.hold, auto - AUDIO.lineHoldPad); return; }
    if (this.hold >= auto) this.next();
  }

  private advance(): void {
    if (this.data_.card || this.finished || this.lineT < 0.2) return;
    if (this.shown < this.full.length) { this.shown = this.full.length; this.body.setText(this.full); this.hold = 0; return; }
    this.next();
  }

  private next(): void {
    this.i += 1;
    const line = this.data_.lines[this.i];
    if (!line) { this.finish(); return; }
    this.data_.onLine?.(line, this.i);
    bus.emit('line', { who: line.who, text: line.voice ?? line.text });
    this.full = line.text;
    this.shown = 0;
    this.lineT = 0;
    this.hold = 0;
    const who = line.who ?? '';
    const pf = PORTRAIT[who];
    const bx = 150; const by = H - CINE.bar - 170; const bw = W - 300; const bh = 150;
    this.box.clear();
    panel(this.box, bx, by, bw, bh, 0.92, who === 'SYSTEM' ? 0x40e0ff : 0xc89a3a);
    let tx = bx + 28;
    if (pf) {
      this.box.fillStyle(0x000000, 0.6).fillRoundedRect(bx + 16, by + 16, 118, 118, 10);
      this.box.lineStyle(2, 0xc89a3a, 0.7).strokeRoundedRect(bx + 16, by + 16, 118, 118, 10);
      this.portrait.setFrame(pf).setPosition(bx + 75, by + 75).setVisible(true).setFlipX(who !== 'Jin');
      tx = bx + 152;
    } else this.portrait.setVisible(false);
    this.who.setText(who).setPosition(tx, by + 16).setColor(NAME_COLORS[who] ?? '#ff9a9a');
    this.body.setText('').setPosition(tx, by + 50).setStyle({ wordWrap: { width: bx + bw - tx - 28 } });
    this.body.setColor(who === 'Jin' ? '#f8e8b0' : '#ffffff');
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    if (!this.data_.card) bus.emit('line', null);
    const [top, bot] = this.bars;
    this.children.list.filter((o) => !this.bars.includes(o as Phaser.GameObjects.Rectangle)).forEach((o) => (o as Phaser.GameObjects.Components.Visible & Phaser.GameObjects.GameObject).setVisible?.(false));
    this.tweens.add({ targets: top, y: -CINE.bar / 2, duration: 300 });
    this.tweens.add({ targets: bot, y: H + CINE.bar / 2, duration: 300 });
    this.time.delayedCall(320, () => { this.scene.stop(); this.data_.onDone(); });
  }
}
