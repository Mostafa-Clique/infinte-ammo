import type Phaser from 'phaser';
import { TOUCH } from '../config/balance';
import { touch } from '../core/touch';
import { bus } from '../core/events';

export const W = 1280;
export const H = 720;
export const FONT = '"Trebuchet MS", Verdana, sans-serif';
/** Display face (Kenney Future Narrow, CC0) for big titles only; small sizes read better in the system face. */
export const FONT_TITLE = '"Future", "Trebuchet MS", Verdana, sans-serif';

export function text(scene: Phaser.Scene, x: number, y: number, s: string, size = 20, color = '#ffffff', extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  const px = touch.enabled && size <= 20 ? Math.round(size * TOUCH.fontScale) : size;
  return scene.add.text(x, y, s, { fontFamily: size >= 30 ? FONT_TITLE : FONT, fontSize: `${px}px`, color, ...extra });
}

/** A clickable text button. */
export function button(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, width = 420, enabled = true) {
  const bg = scene.add.rectangle(x, y, width, 46, enabled ? 0x2a2a3a : 0x1a1a1a).setStrokeStyle(2, enabled ? 0xf0c040 : 0x444444);
  const t = text(scene, x, y, label, 18, enabled ? '#ffffff' : '#666666').setOrigin(0.5);
  if (enabled) {
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setFillStyle(0x3a3a55));
    bg.on('pointerout', () => bg.setFillStyle(0x2a2a3a));
    bg.on('pointerdown', () => { bus.emit('ui', { kind: 'click' }); onClick(); });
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

/** A dark rounded panel with a gold rim (drawn, so it works in every renderer). */
export function panel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, alpha = 0.72, rim = 0xc89a3a): void {
  g.fillStyle(0x000000, 0.35).fillRoundedRect(x + 3, y + 4, w, h, 10);
  g.fillStyle(0x15121c, alpha).fillRoundedRect(x, y, w, h, 10);
  g.lineStyle(2, rim, 0.9).strokeRoundedRect(x, y, w, h, 10);
  g.lineStyle(1, 0xffffff, 0.08).strokeRoundedRect(x + 3, y + 3, w - 6, h - 6, 8);
}

/** A bar with a dark track, a fill and a light top edge. */
export function bar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, frac: number, color: number): void {
  const f = Math.max(0, Math.min(1, frac));
  g.fillStyle(0x000000, 0.65).fillRoundedRect(x, y, w, h, h / 2);
  if (f > 0) {
    g.fillStyle(color, 1).fillRoundedRect(x, y, Math.max(h, w * f), h, h / 2);
    g.fillStyle(0xffffff, 0.25).fillRect(x + h / 2, y + 2, Math.max(0, w * f - h), Math.max(1, h / 4));
  }
  g.lineStyle(1, 0x000000, 0.8).strokeRoundedRect(x, y, w, h, h / 2);
}
