import type Phaser from 'phaser';
import { TOUCH } from '../config/balance';
import { touch } from '../core/touch';

export const W = 1280;
export const H = 720;
export const FONT = '"Trebuchet MS", Verdana, sans-serif';

export function text(scene: Phaser.Scene, x: number, y: number, s: string, size = 20, color = '#ffffff', extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  const px = touch.enabled && size <= 20 ? Math.round(size * TOUCH.fontScale) : size;
  return scene.add.text(x, y, s, { fontFamily: FONT, fontSize: `${px}px`, color, ...extra });
}

/** A clickable text button. */
export function button(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, width = 420, enabled = true) {
  const bg = scene.add.rectangle(x, y, width, 46, enabled ? 0x2a2a3a : 0x1a1a1a).setStrokeStyle(2, enabled ? 0xf0c040 : 0x444444);
  const t = text(scene, x, y, label, 18, enabled ? '#ffffff' : '#666666').setOrigin(0.5);
  if (enabled) {
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setFillStyle(0x3a3a55));
    bg.on('pointerout', () => bg.setFillStyle(0x2a2a3a));
    bg.on('pointerdown', onClick);
  }
  return { bg, t };
}

/** A texture of the given shape drawn in the given colour (made once, cached). Works in both WebGL and Canvas
 *  renderers, unlike tint, which the Canvas renderer ignores. */
export function tex(scene: Phaser.Scene, shape: 'circle' | 'ring' | 'px' | 'tracer', color: number): string {
  const key = `${shape}-${color.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.add.graphics();
  if (shape === 'circle') { g.fillStyle(color, 1).fillCircle(32, 32, 32); g.generateTexture(key, 64, 64); }
  else if (shape === 'ring') { g.lineStyle(4, color, 1).strokeCircle(32, 32, 29); g.generateTexture(key, 64, 64); }
  else if (shape === 'px') { g.fillStyle(color, 1).fillRect(0, 0, 8, 8); g.generateTexture(key, 8, 8); }
  else { g.fillStyle(color, 1).fillRoundedRect(0, 0, 24, 6, 3); g.generateTexture(key, 24, 6); }
  g.destroy();
  return key;
}
