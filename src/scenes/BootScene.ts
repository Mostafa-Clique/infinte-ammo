import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create(): void {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillCircle(32, 32, 32);
    g.generateTexture('circle', 64, 64);
    g.clear();
    g.lineStyle(4, 0xffffff, 1).strokeCircle(32, 32, 29);
    g.generateTexture('ring', 64, 64);
    g.clear();
    g.fillStyle(0xffffff, 1).fillRect(0, 0, 8, 8);
    g.generateTexture('px', 8, 8);
    g.clear();
    g.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, 24, 6, 3);
    g.generateTexture('tracer', 24, 6);
    g.destroy();
    this.scene.start('Title');
  }
}
