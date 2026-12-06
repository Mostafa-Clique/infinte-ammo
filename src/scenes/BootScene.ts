import Phaser from 'phaser';
import { ATLAS } from '../config/art';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload(): void {
    const t = this.add.text(640, 360, 'Loading...', { fontFamily: 'sans-serif', fontSize: '28px', color: '#f0c040' }).setOrigin(0.5);
    this.load.on('progress', (p: number) => t.setText(`Loading... ${Math.round(p * 100)}%`));
    this.load.atlas(ATLAS, 'assets/art.png', 'assets/art.json');
  }

  create(): void {
    this.textures.get(ATLAS).setFilter(Phaser.Textures.FilterMode.NEAREST);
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
    g.clear();
    // Soft contact shadow under every body.
    for (let i = 6; i >= 1; i--) { g.fillStyle(0x000000, 0.07).fillEllipse(32, 12, 64 * (i / 6), 22 * (i / 6)); }
    g.generateTexture('shadow', 64, 24);
    g.clear();
    // Oil barrel, top-down: rim, lid, hazard stripe.
    g.fillStyle(0x5a1408, 1).fillCircle(18, 18, 17);
    g.fillStyle(0xb8321a, 1).fillCircle(18, 18, 15);
    g.lineStyle(2, 0x6a1a0a, 1).strokeCircle(18, 18, 11).strokeCircle(18, 18, 6);
    g.fillStyle(0xf0c040, 1).fillRect(8, 16, 20, 4);
    g.fillStyle(0xffffff, 0.35).fillCircle(12, 11, 3);
    g.generateTexture('barrel', 36, 36);
    g.destroy();
    // Wait for the bundled fonts so the first texts use them.
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    const go = () => this.scene.start('Title');
    if (fonts?.load) {
      Promise.race([
        Promise.all([fonts.load('24px "Future"'), fonts.load('24px "PixelK"')]),
        new Promise((r) => setTimeout(r, 2500)),
      ]).then(go, go);
    } else go();
  }
}
