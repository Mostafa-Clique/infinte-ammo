// The Awakened Mall: guns, gear, a revive charm, and the door to the Hunting Grounds.
import Phaser from 'phaser';
import { SHOP_ITEMS, WEAPONS, type WeaponId } from '../config/balance';
import { ARENAS } from '../config/arenas';
import { huntWaves } from '../systems/PowerCurve';
import { flow } from '../core/flow';
import { run } from '../core/RunState';
import { bus } from '../core/events';
import { button, FONT, H, panel, text, W } from './ui';
import { ATLAS, GUN_ART } from '../config/art';

const CLERK_LINES = [
  'Welcome to the Awakened Mall! Everything is non-refundable, including you.',
  'Excellent choice. Excellent wallet.',
  'Infinite Magazine applies to everything you buy. Management has not noticed.',
  'Spent over 30,000? Free shower and lunch. (You need the shower.)',
  'Hunting Grounds are open. Grind now, cry less later.',
];

interface Card { x: number; y: number; w: number; h: number }

export class ShopScene extends Phaser.Scene {
  private left = false;
  private line = 0;
  private gearPage = 0;

  constructor() { super('Shop'); }

  create(): void {
    this.left = false;
    this.gearPage = 0;
    this.line = run.credits > 30000 ? 3 : 0;
    flow.save(); // also after a Hunting Grounds trip
    bus.emit('mood', { mood: 'shop' });
    this.draw();
  }

  private draw(): void {
    this.children.removeAll(true);
    this.cameras.main.setBackgroundColor(0x12141c);
    const bg = this.add.graphics();
    // Floor tiles strip and soft spotlights.
    for (let x = 0; x < W; x += 64) for (let y = 560; y < H; y += 64) this.add.image(x + 32, y + 32, ATLAS, 'tiles/factory_floor_mesh0').setScale(2).setAlpha(0.35);
    for (let i = 0; i < 4; i++) bg.fillStyle(0xf0c040, 0.025).fillCircle(160 + i * 320, 0, 260);

    // Header: clerk, title, credits.
    this.add.image(70, 72, ATLAS, 'chars/elite_alt').setScale(3);
    const say = this.add.graphics();
    panel(say, 120, 26, 560, 84, 0.85);
    text(this, 140, 36, 'Mall Clerk', 15, '#f0c040', { fontStyle: 'bold' });
    text(this, 140, 58, CLERK_LINES[this.line], 15, '#ffffff', { wordWrap: { width: 520 } });
    text(this, 870, 46, 'AWAKENED MALL', 40, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5);
    const cp = this.add.graphics();
    panel(cp, 1040, 26, 214, 52, 0.85);
    text(this, 1240, 52, `${run.credits.toLocaleString()} cr`, 20, '#ffd860', { fontStyle: 'bold' }).setOrigin(1, 0.5);

    // Guns row.
    text(this, 40, 126, 'GUNS', 16, '#9a9aaa', { fontStyle: 'bold' });
    const guns: WeaponId[] = ['storm', 'nova', 'longwind'];
    const cw = 232; const ch = 150; const gap = 12;
    guns.forEach((id, i) => {
      const w = WEAPONS[id];
      const locked = id === 'longwind' && run.act < 2;
      const owned = run.owned.includes(id);
      const can = !owned && !locked && run.credits >= w.price;
      this.card({ x: 40 + i * (cw + gap), y: 148, w: cw, h: ch }, {
        icon: GUN_ART[id], iconScale: 2.6, name: w.name,
        desc: `${w.damage}${w.pellets > 1 ? ' x' + w.pellets : ''} dmg  ${w.rate}/s  ${Math.round(w.range / 32)} m`,
        status: owned ? (run.weapon === id ? 'EQUIPPED' : 'OWNED: tap to equip') : locked ? 'Unlocks after Act 2' : `${w.price.toLocaleString()} cr`,
        state: owned ? 'owned' : can ? 'buy' : 'no',
        onClick: () => {
          if (owned) { run.weapon = id; this.draw(); return; }
          run.credits -= w.price; run.owned.push(id); run.weapon = id; this.line = 1; bus.emit('ui', { kind: 'buy' }); this.draw();
        },
      });
    });
    // Loadout box beside the guns.
    const lb = this.add.graphics();
    panel(lb, 40 + 3 * (cw + gap), 148, W - 80 - 3 * (cw + gap), ch, 0.7);
    text(this, 40 + 3 * (cw + gap) + 18, 160, 'YOUR KIT', 15, '#9a9aaa', { fontStyle: 'bold' });
    run.owned.forEach((id, i) => this.add.image(40 + 3 * (cw + gap) + 40 + i * 56, 210, ATLAS, GUN_ART[id]).setScale(2));
    const g = run.gear;
    const kit = [`Max HP ${run.maxHp}`, g.total('damage') ? `Dmg +${Math.round(g.total('damage') * 100)}%` : '', g.total('range') ? `Range +${Math.round(g.total('range') * 100)}%` : '', g.total('speed') ? `Speed +${Math.round(g.total('speed') * 100)}%` : '', g.has('charm') ? 'Revive Charm x1' : ''].filter(Boolean).join('   ');
    text(this, 40 + 3 * (cw + gap) + 18, 248, kit, 14, '#d8d8d8', { wordWrap: { width: W - 120 - 3 * (cw + gap) } });

    // Gear grid.
    text(this, 40, 312, 'GEAR', 16, '#9a9aaa', { fontStyle: 'bold' });
    const gw = 162; const gh = 150; const per = 7;
    // What is for sale now, plus a peek at the next act's stock; 7 cards a page.
    const stock = SHOP_ITEMS.filter((it) => it.minAct <= Math.max(2, run.act + 1));
    const pages = Math.ceil(stock.length / per);
    this.gearPage = Math.min(this.gearPage, pages - 1);
    if (pages > 1) {
      const newer = stock.slice(per).some((it) => g.canBuy(it.id, run.credits, run.act));
      // Small pager (fits the 36 px gap between the kit panel and the cards).
      const pager = (x: number, label: string, step: number) => {
        const r = this.add.rectangle(x, 316, 40, 28, 0x2a2a3a).setStrokeStyle(2, 0xf0c040).setInteractive({ useHandCursor: true });
        r.on('pointerdown', () => { this.gearPage = (this.gearPage + pages + step) % pages; this.draw(); });
        this.add.text(x, 316, label, { fontFamily: FONT, fontSize: '18px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
      };
      pager(1100, '<', -1);
      this.add.text(1160, 316, `${this.gearPage + 1} / ${pages}`, { fontFamily: FONT, fontSize: '15px', color: '#d0d0d0' }).setOrigin(0.5);
      pager(1220, '>', 1);
      if (newer && this.gearPage === 0) this.add.text(1072, 316, 'NEW GEAR', { fontFamily: FONT, fontSize: '15px', color: '#ffd860', fontStyle: 'bold' }).setOrigin(1, 0.5);
    }
    stock.slice(this.gearPage * per, this.gearPage * per + per).forEach((it, i) => {
      const locked = run.act < it.minAct;
      const owned = it.consumable ? (g.charges[it.id] ?? 0) >= (it.max ?? 1) : g.owned.includes(it.id);
      const can = g.canBuy(it.id, run.credits, run.act);
      this.card({ x: 40 + i * (gw + 10), y: 334, w: gw, h: gh }, {
        icon: it.icon, iconScale: 1.6, name: it.name, desc: it.desc,
        status: owned ? (it.consumable ? 'HELD' : 'OWNED') : locked ? `Unlocks after Act ${it.minAct}` : `${it.price.toLocaleString()} cr`,
        state: owned ? 'owned' : can ? 'buy' : 'no',
        onClick: () => {
          const leftCr = g.buy(it.id, run.credits, run.act);
          if (leftCr === null) return;
          run.credits = leftCr;
          bus.emit('ui', { kind: 'buy' });
          if (it.stats.maxHp) { run.maxHp += it.stats.maxHp; run.hp = run.maxHp; }
          this.line = run.credits > 30000 ? 3 : 1;
          this.draw();
        },
      });
    });

    // Hunting Grounds and Continue.
    const hb = this.add.graphics();
    panel(hb, 40, 512, 760, 150, 0.85, 0x60c060);
    const area = ARENAS[run.act]?.name ?? 'the last area';
    text(this, 60, 526, 'HUNTING GROUNDS (optional)', 20, '#90e090', { fontStyle: 'bold' });
    text(this, 60, 556, `Back to ${area}: ${huntWaves(run.act)} waves (3 per act so far). Kills still count. Later acts expect a hunter who clears them all; skip it for the hard way.`, 14, '#d0d0d0', { wordWrap: { width: 500 } });
    button(this, 680, 596, 'HUNT', () => this.go(() => this.scene.start('Act', { act: run.act, hunt: true })), 200);
    button(this, 1030, 596, 'Continue the story', () => this.go(() => flow.next(this)), 380);
  }

  private go(fn: () => void): void {
    if (this.left) return;
    this.left = true;
    fn();
  }

  private card(c: Card, o: { icon: string; iconScale: number; name: string; desc: string; status: string; state: 'buy' | 'owned' | 'no'; onClick: () => void }): void {
    const g = this.add.graphics();
    const rim = o.state === 'buy' ? 0xf0c040 : o.state === 'owned' ? 0x60c060 : 0x3a3a46;
    const paint = (hover: boolean) => {
      g.clear();
      panel(g, c.x, c.y, c.w, c.h, hover ? 0.95 : 0.8, hover ? 0xffffff : rim);
      g.fillStyle(0x000000, 0.35).fillRoundedRect(c.x + 10, c.y + 10, 52, 52, 8);
    };
    paint(false);
    this.add.image(c.x + 36, c.y + 36, ATLAS, o.icon).setScale(o.iconScale).setAlpha(o.state === 'no' ? 0.5 : 1);
    // Fixed sizes here (no touch upscaling): the cards are already sized for the 1280 canvas.
    const fixed = (x: number, y: number, str: string, px: number, color: string, extra: Phaser.Types.GameObjects.Text.TextStyle = {}) => this.add.text(x, y, str, { fontFamily: FONT, fontSize: `${px}px`, color, ...extra });
    fixed(c.x + 72, c.y + 14, o.name, 17, o.state === 'no' ? '#8a8a8a' : '#ffffff', { fontStyle: 'bold', wordWrap: { width: c.w - 80 } });
    fixed(c.x + 12, c.y + 70, o.desc, 15, '#c8c8d0', { wordWrap: { width: c.w - 24 } });
    fixed(c.x + c.w / 2, c.y + c.h - 20, o.status, 15, o.state === 'buy' ? '#ffd860' : o.state === 'owned' ? '#90e090' : '#777777', { fontStyle: 'bold' }).setOrigin(0.5);
    if (o.state === 'no') return;
    const hit = this.add.zone(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => paint(true));
    hit.on('pointerout', () => paint(false));
    hit.on('pointerdown', o.onClick);
  }
}
