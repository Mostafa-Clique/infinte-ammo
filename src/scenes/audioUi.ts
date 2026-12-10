// Music / Sound / Voices switches, shared by the title and the pause menu.
import type Phaser from 'phaser';
import { audioPrefs } from '../audio/game';
import type { AudioChannel } from '../systems/AudioPrefs';
import { button } from './ui';

const LABEL: Record<AudioChannel, string> = { music: 'Music', sfx: 'Sound', voice: 'Voices' };
const label = (c: AudioChannel) => `${LABEL[c]}: ${audioPrefs.get(c) ? 'ON' : 'off'}`;

/** Three toggle buttons: a column at (x, y) stepping by `gap`, or a row when `row` is set (gap = spacing in x). */
export function audioButtons(scene: Phaser.Scene, x: number, y: number, width: number, gap: number, row = false): void {
  const btns = (['music', 'sfx', 'voice'] as AudioChannel[]).map((c, i) => {
    const b = button(scene, row ? x + (i - 1) * gap : x, row ? y : y + i * gap, label(c), () => { audioPrefs.toggle(c); }, width);
    return { c, b };
  });
  const off = audioPrefs.onChange(() => btns.forEach(({ c, b }) => b.t.setText(label(c))));
  scene.events.once('shutdown', off);
}
