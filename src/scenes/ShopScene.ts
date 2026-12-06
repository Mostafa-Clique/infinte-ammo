import Phaser from 'phaser';
import { SHOP_ITEMS, WEAPONS, type WeaponId } from '../config/balance';
import { flow } from '../core/flow';
import { run } from '../core/RunState';
import { button, text, W } from './ui';
import { ATLAS, GUN_ART } from '../config/art';

export class ShopScene extends Phaser.Scene {
  private left = false;

  constructor() { super('Shop'); }

  create(): void {
    this.left = false;
    this.draw();
  }

  private draw(): void {
    this.children.removeAll(true);
    this.cameras.main.setBackgroundColor(0x141820);
    text(this, W / 2, 60, 'AWAKENED MALL', 44, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5);
    text(this, W / 2, 110, `Credits: ${run.credits.toLocaleString()}`, 24).setOrigin(0.5);
    const offers: WeaponId[] = ['storm', 'nova'];
    if (run.act >= 2) offers.push('longwind');
    let y = 190;
    for (const id of offers) {
      const w = WEAPONS[id];
      const owned = run.owned.includes(id);
      const afford = run.credits >= w.price;
      const label = owned ? `${w.name}  (owned)` : `${w.name}  ${w.price.toLocaleString()} cr`;
      button(this, W / 2, y, label, () => {
        run.credits -= w.price;
        run.owned.push(id);
        run.weapon = id;
        this.draw();
      }, 560, !owned && afford);
      this.add.image(W / 2 - 320, y, ATLAS, GUN_ART[id]).setScale(2.2);
      text(this, W / 2 + 300, y, `${w.damage}${w.pellets > 1 ? ' x' + w.pellets : ''} dmg, ${w.rate}/s, ${Math.round(w.range / 32)} m`, 15, '#999999').setOrigin(0, 0.5);
      y += 64;
    }
    const suitOwned = !!run.flags.suit;
    button(this, W / 2, y, suitOwned ? `${SHOP_ITEMS.suit.name} (owned)` : `${SHOP_ITEMS.suit.name}  ${SHOP_ITEMS.suit.price.toLocaleString()} cr`, () => {
      run.credits -= SHOP_ITEMS.suit.price;
      run.flags.suit = true;
      run.maxHp += SHOP_ITEMS.suit.maxHp;
      run.hp = run.maxHp;
      this.draw();
    }, 560, !suitOwned && run.credits >= SHOP_ITEMS.suit.price);
    y += 64;
    text(this, W / 2, y + 10, run.credits > 30000 ? 'Spent over 30,000 before? Free shower and lunch. (You needed the shower.)' : 'Infinite Magazine applies to everything you buy. The shop has not noticed.', 16, '#888888').setOrigin(0.5);
    button(this, W / 2, 640, 'Continue', () => { if (this.left) return; this.left = true; flow.next(this); }, 300);
  }
}
