import Phaser from 'phaser';
import { flow } from '../core/flow';
import { touch } from '../core/touch';
import { button, H, tex, text, W } from './ui';
import { ATLAS } from '../config/art';
import { achievements } from '../core/achieve';
import { ACHIEVEMENTS } from '../systems/Achievements';
import { bus } from '../core/events';
import { audioButtons } from './audioUi';
import { canOfferInstall, hasPrompt, isIOS, promptInstall } from '../core/install';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0d0d14);
    bus.emit('line', null);
    bus.emit('mood', { mood: 'title' });
    for (let i = 0; i < 60; i++) {
      this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), tex(this, 'px', 0xf0c040)).setAlpha(0.15 + Math.random() * 0.3).setScale(0.3 + Math.random());
    }
    // The cast, lined up: everyone who calls him trash.
    const cast = ['chars/uncle', 'chars/elite', 'chars/bodyguard_alt', 'chars/goblinCommander', 'chars/queen_alt', 'chars/hero', 'chars/tiger', 'chars/ghostHand', 'chars/bloodRaven', 'chars/warden'];
    cast.forEach((f, i) => {
      const x = W / 2 + (i - (cast.length - 1) / 2) * 104;
      const hero = f === 'chars/hero';
      this.add.image(x, 590 + (hero ? -6 : 0), 'shadow').setScale(hero ? 1.6 : 1.2).setAlpha(0.8);
      const im = this.add.image(x, 560, ATLAS, f).setScale(hero ? 3.4 : 2.6).setOrigin(0.5, 0.75);
      if (!hero) im.setAlpha(0.75); else this.tweens.add({ targets: im, y: 552, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut' });
    });
    text(this, W / 2, 120, 'INFINITE AMMO', 84, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5);
    text(this, W / 2, 195, 'Everyone calls the Gunslinger trash.', 26, '#cccccc').setOrigin(0.5);
    text(this, W / 2, 228, 'He has infinite ammo, x9999 range and +9999 attack.', 22, '#999999').setOrigin(0.5);
    // Continue a saved run, or start a new one (a second press confirms over a save).
    const save = flow.saved();
    if (save) {
      const when = new Date(save.savedAt);
      button(this, W / 2, 284, `CONTINUE: ${save.label}`, () => flow.resume(this), 520);
      text(this, W / 2, 318, `saved ${when.toLocaleDateString()} ${when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, 13, '#888888').setOrigin(0.5);
      let armed = false;
      const nb = button(this, W / 2, 356, 'New game', () => {
        if (!armed) { armed = true; nb.t.setText('Press again: this replaces your save'); this.time.delayedCall(3000, () => { armed = false; nb.t.setText('New game'); }); return; }
        flow.start(this);
      }, 520);
    } else button(this, W / 2, 300, 'START (F-rank, officially)', () => flow.start(this));
    if (touch.enabled) {
      text(this, W / 2, 392, 'Left thumb: move.   Right thumb: drag to aim and fire, or just hold to auto-aim.', 16, '#bbbbbb').setOrigin(0.5);
      text(this, W / 2, 420, 'DASH and GUN buttons on the right.   Tap to advance dialogue.   Pause: top-right button.', 16, '#bbbbbb').setOrigin(0.5);
    } else {
      text(this, W / 2, 400, 'WASD move   Mouse aim   Hold left click fire   Space dash   1-4 weapons   E / click advance   Esc pause   F fullscreen', 16, '#888888').setOrigin(0.5);
    }
    audioButtons(this, W - 140, 96, 220, 50);
    button(this, W - 140, 40, 'Fullscreen (F)', () => { try { this.scale.toggleFullscreen(); } catch { /* the frame may refuse */ } }, 220);
    if (achievements.count()) text(this, 24, 24, `Achievements ${achievements.count()} / ${ACHIEVEMENTS.length}`, 15, '#f0c040', { fontStyle: 'bold' });
    // Install as an app (only where the game runs as its own page, not inside a viewer frame).
    if (canOfferInstall()) {
      const iy = touch.enabled ? 462 : 440;
      const offer = () => {
        const b = button(this, W / 2, iy, 'Install as an app', async () => { if (await promptInstall()) { b.t.setText('Installed: open it from your home screen'); } }, 360);
      };
      if (hasPrompt()) offer();
      else if (!isIOS()) {
        // Chrome announces installability a moment after load.
        const ev = this.time.addEvent({ delay: 500, loop: true, callback: () => { if (hasPrompt()) { ev.remove(); offer(); } } });
      } else {
        text(this, W / 2, iy, 'Install: tap Share, then "Add to Home Screen"', 16, '#9ad0ff').setOrigin(0.5);
      }
    }
    text(this, W / 2, 690, 'A silly single-player prototype. No goblins were paid fairly.   Art: Dungeon Crawl Stone Soup tiles and Kenney (CC0)', 13, '#666666').setOrigin(0.5);
  }
}
