// Multiple choice overlay (Trial 3). The caller pauses itself and gets the picked index.
import Phaser from 'phaser';
import { button, H, text, W } from './ui';

export class ChoiceScene extends Phaser.Scene {
  constructor() { super('Choice'); }

  create(data: { prompt: string; note?: string; options: string[]; onPick: (i: number) => void }): void {
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.8);
    text(this, W / 2, 120, data.prompt, 34, '#e0d8b0', { fontStyle: 'bold', align: 'center', wordWrap: { width: W - 200 } }).setOrigin(0.5);
    if (data.note) text(this, W / 2, 190, data.note, 20, '#ff9090', { align: 'center', wordWrap: { width: W - 200 } }).setOrigin(0.5);
    data.options.forEach((o, i) => {
      button(this, W / 2, 290 + i * 80, o, () => { this.scene.stop(); data.onPick(i); }, 600);
    });
  }
}
