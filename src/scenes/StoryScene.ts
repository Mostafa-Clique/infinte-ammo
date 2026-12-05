import Phaser from 'phaser';
import { flow } from '../core/flow';
import { run } from '../core/RunState';
import type { StoryPage } from '../config/script';
import { button, H, text, W } from './ui';

const COLORS: Record<string, string> = {
  Jin: '#f0c040', SYSTEM: '#40e0ff', 'Uncle Harlow': '#6aa0e0', Celeste: '#c0e8ff', 'Aunt Vera': '#a0a0e0',
  'Grave Warden': '#c060ff', Monument: '#e0d8b0',
};

export class StoryScene extends Phaser.Scene {
  private pages: StoryPage[] = [];
  private i = 0;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private locked = false;
  private done = false;

  constructor() { super('Story'); }

  init(data: { pages: StoryPage[] }): void {
    this.pages = data.pages;
    this.i = 0;
    this.done = false;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(this.pages[0]?.bg ?? 0x101018);
    this.input.keyboard?.on('keydown-E', () => this.advance());
    this.input.keyboard?.on('keydown-SPACE', () => this.advance());
    this.input.keyboard?.on('keydown-ENTER', () => this.advance());
    this.input.on('pointerdown', () => this.advance());
    this.show();
  }

  private show(): void {
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const p = this.pages[this.i];
    if (!p) { if (!this.done) { this.done = true; flow.next(this); } return; }
    if (p.bg !== undefined) this.cameras.main.setBackgroundColor(p.bg);
    const who = p.who ?? '';
    const color = COLORS[who] ?? '#ffffff';
    const box = this.add.rectangle(W / 2, H - 170, W - 120, 220, 0x000000, 0.7).setStrokeStyle(2, 0x444455);
    const name = text(this, 90, H - 270, who, 26, color, { fontStyle: 'bold' });
    const body = text(this, 90, H - 230, p.text, 24, who === 'Jin' ? '#f8e8b0' : '#ffffff', { wordWrap: { width: W - 200 } });
    this.objs.push(box, name, body);
    this.locked = !!p.choices;
    if (p.choices) {
      p.choices.forEach((c, k) => {
        const b = button(this, W / 2, 140 + k * 70, c.label, () => {
          run.flags[c.flag] = true;
          this.locked = false;
          this.time.delayedCall(10, () => this.advance());
        }, 640);
        this.objs.push(b.bg, b.t);
      });
    } else {
      this.objs.push(text(this, W - 90, H - 80, 'click / E', 16, '#777777').setOrigin(1, 0.5));
    }
  }

  advance(): void {
    if (this.locked || this.done) return;
    this.i += 1;
    this.show();
  }
}
