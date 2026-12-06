import Phaser from 'phaser';
import { LEVEL_CAP_F, LEVEL_CAP_SPIRIT, TOUCH, WEAPONS } from '../config/balance';
import { touch } from '../core/touch';
import { bus } from '../core/events';
import { run } from '../core/RunState';
import { H, text, W } from './ui';

interface Caption { who?: string; text: string; time: number }

export class HudScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private lvText!: Phaser.GameObjects.Text;
  private statText!: Phaser.GameObjects.Text;
  private moneyText!: Phaser.GameObjects.Text;
  private weaponText!: Phaser.GameObjects.Text;
  private bossText!: Phaser.GameObjects.Text;
  private objText!: Phaser.GameObjects.Text;
  private capWho!: Phaser.GameObjects.Text;
  private capText!: Phaser.GameObjects.Text;
  private boss: { name: string; hp: number; maxHp: number } | null = null;
  private captions: Caption[] = [];
  private capLeft = 0;
  private flash = 0;
  heat = 0;
  private unsub: (() => void)[] = [];

  constructor() { super('Hud'); }

  create(): void {
    this.g = this.add.graphics();
    this.hpText = text(this, 24, 18, '', 16, '#ffffff', { fontStyle: 'bold' });
    this.lvText = text(this, 24, 66, '', 16, '#f0c040', { fontStyle: 'bold' });
    this.statText = text(this, 24, 104, '', 14, '#a0d0ff', { lineSpacing: 2 });
    this.moneyText = text(this, W - 24, 18, '', 18, '#f0c040', { align: 'right' }).setOrigin(1, 0);
    this.weaponText = touch.enabled ? text(this, 24, 200, '', 18, '#ffffff') : text(this, 24, H - 34, '', 18, '#ffffff');
    this.bossText = text(this, W / 2, 16, '', 18, '#ff8080', { fontStyle: 'bold' }).setOrigin(0.5, 0);
    this.objText = text(this, W / 2, 70, '', 18, '#ffffff', { align: 'center', stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5, 0);
    this.capWho = text(this, W / 2, H - 98, '', 18, '#f0c040', { fontStyle: 'bold', stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5, 0);
    this.capText = text(this, W / 2, H - 74, '', 20, '#ffffff', { align: 'center', stroke: '#000000', strokeThickness: 4, wordWrap: { width: 900 } }).setOrigin(0.5, 0);
    this.unsub = [
      bus.on('caption', (c) => {
        // Jin's lines interrupt; keep the queue short so captions stay timely.
        if (this.captions.length > 2) this.captions.shift();
        this.captions.push({ who: c.who, text: c.text, time: c.time ?? 3.2 });
      }),
      bus.on('bossBar', (b) => { this.boss = b; }),
      bus.on('objective', (o) => this.objText.setText(o.text)),
      bus.on('playerDamaged', (d) => { if (!d.blocked) this.flash = 0.25; }),
    ];
    this.events.once('shutdown', () => { this.unsub.forEach((u) => u()); touch.move = null; touch.aim = null; });
    this.setupTouch();
  }

  private touchG!: Phaser.GameObjects.Graphics;
  private touchLabels: Phaser.GameObjects.Text[] = [];

  private setupTouch(): void {
    this.touchG = this.add.graphics().setDepth(10);
    const b = TOUCH.dashButton; const sw = TOUCH.swapButton;
    this.touchLabels = [
      text(this, b.x, b.y, 'DASH', 18, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5).setDepth(11),
      text(this, sw.x, sw.y, 'GUN', 16, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5).setDepth(11),
    ];
    const inBtn = (p: Phaser.Input.Pointer, c: { x: number; y: number; r: number }) => Math.hypot(p.x - c.x, p.y - c.y) <= c.r + 10;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!touch.enabled || !p.wasTouch) return;
      if (inBtn(p, b)) { touch.dashQueued = true; return; }
      if (inBtn(p, sw)) { touch.switchQueued = true; return; }
      const st = { id: p.id, ox: p.x, oy: p.y, x: p.x, y: p.y };
      if (p.x < W / 2) { if (!touch.move) touch.move = st; } else if (!touch.aim) touch.aim = st;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      for (const st of [touch.move, touch.aim]) {
        if (st && st.id === p.id) {
          st.x = p.x; st.y = p.y;
          // Let the base follow a thumb that drags past the edge, so the stick never feels stuck.
          const dx = st.x - st.ox; const dy = st.y - st.oy; const d = Math.hypot(dx, dy);
          if (d > TOUCH.radius * 1.4) { st.ox = st.x - (dx / d) * TOUCH.radius * 1.4; st.oy = st.y - (dy / d) * TOUCH.radius * 1.4; }
        }
      }
    });
    const up = (p: Phaser.Input.Pointer) => {
      if (touch.move?.id === p.id) touch.move = null;
      if (touch.aim?.id === p.id) touch.aim = null;
    };
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);
  }

  private drawTouch(): void {
    const g = this.touchG;
    g.clear();
    const show = touch.enabled;
    this.touchLabels.forEach((t) => t.setVisible(show));
    if (!show) return;
    const b = TOUCH.dashButton; const sw = TOUCH.swapButton;
    g.fillStyle(0xffffff, 0.12).fillCircle(b.x, b.y, b.r).lineStyle(3, 0xffffff, 0.4).strokeCircle(b.x, b.y, b.r);
    g.fillStyle(0xffffff, 0.12).fillCircle(sw.x, sw.y, sw.r).lineStyle(3, 0xffffff, 0.4).strokeCircle(sw.x, sw.y, sw.r);
    const stick = (st: typeof touch.move, ghostX: number, ghostY: number, color: number) => {
      const ox = st ? st.ox : ghostX; const oy = st ? st.oy : ghostY;
      g.fillStyle(color, st ? 0.18 : 0.07).fillCircle(ox, oy, TOUCH.radius);
      g.lineStyle(2, color, st ? 0.5 : 0.2).strokeCircle(ox, oy, TOUCH.radius);
      let kx = ox; let ky = oy;
      if (st) {
        const dx = st.x - ox; const dy = st.y - oy; const d = Math.hypot(dx, dy); const k = d > TOUCH.radius ? TOUCH.radius / d : 1;
        kx = ox + dx * k; ky = oy + dy * k;
      }
      g.fillStyle(color, st ? 0.6 : 0.2).fillCircle(kx, ky, 30);
    };
    stick(touch.move, 170, 560, 0xffffff);
    stick(touch.aim, 960, 560, 0xff8060);
  }

  update(_t: number, dms: number): void {
    const dt = dms / 1000;
    const g = this.g;
    g.clear();
    // HP
    const hpFrac = run.hp / run.maxHp;
    g.fillStyle(0x000000, 0.6).fillRect(20, 14, 304, 26);
    g.fillStyle(hpFrac > 0.3 ? 0x40c060 : 0xe04040, 1).fillRect(22, 16, 300 * hpFrac, 22);
    this.hpText.setText(`HP ${Math.ceil(run.hp)} / ${run.maxHp}`).setPosition(28, 18);
    // Barrier
    if (run.passives.has('barrier') || run.barrier.layers > 0) {
      g.fillStyle(0x40e0ff, 0.9).fillRect(22, 42, Math.min(300, run.barrier.layers * 2), 6);
    }
    // Level / XP
    const p = run.progression;
    g.fillStyle(0x000000, 0.6).fillRect(20, 88, 304, 10);
    g.fillStyle(0xf0c040, 1).fillRect(22, 90, 300 * p.progress(), 6);
    const cap = run.spiritGunner ? `${LEVEL_CAP_SPIRIT} (Spirit Gunner)` : `${LEVEL_CAP_F} (F-rank)`;
    this.lvText.setText(`Lv ${p.level} / cap ${cap}    Barrier ${run.barrier.layers}`);
    const ps = run.passives;
    const lines: string[] = [];
    if (ps.has('damage')) lines.push(`Damage +${Math.round((ps.damageMult() - 1) * 100)}%`);
    if (ps.has('extension')) lines.push(`Range +${Math.round((ps.rangeMult() - 1) * 100)}%`);
    if (ps.has('agility')) lines.push(`Speed +${Math.round((ps.speedMult() - 1) * 100)}%`);
    if (ps.sealed) lines.push('PASSIVES SEALED');
    this.statText.setText(lines.join('\n'));
    this.moneyText.setText(`${run.credits.toLocaleString()} cr\nScore ${run.score.points.toLocaleString()}\nKills ${run.score.kills}`);
    // Weapons
    this.weaponText.setText(touch.enabled
      ? `${WEAPONS[run.weapon].name}${ps.has('infinite') ? '   AMMO: INF' : ''}`
      : run.owned.map((id, i) => `${i + 1} ${id === run.weapon ? '[' + WEAPONS[id].name + ']' : WEAPONS[id].name}`).join('   ') + (ps.has('infinite') ? '     AMMO: INF' : ''));
    if (run.weapon === 'pump' && this.heat > 0) {
      const hy = touch.enabled ? 190 : H - 50;
      g.fillStyle(0x000000, 0.6).fillRect(20, hy, 160, 8);
      g.fillStyle(this.heat >= 0.99 ? 0xff2020 : 0xff8020, 1).fillRect(20, hy, 160 * this.heat, 8);
    }
    // Boss
    if (this.boss) {
      const f = Math.max(0, this.boss.hp / this.boss.maxHp);
      g.fillStyle(0x000000, 0.7).fillRect(W / 2 - 300, 40, 600, 16);
      g.fillStyle(0xc02040, 1).fillRect(W / 2 - 298, 42, 596 * f, 12);
      g.lineStyle(2, 0xffffff, 0.8).lineBetween(W / 2 - 298 + 596 * 0.3, 38, W / 2 - 298 + 596 * 0.3, 58);
      this.bossText.setText(this.boss.name);
    } else this.bossText.setText('');
    // Captions
    if (this.capLeft > 0) this.capLeft -= dt;
    if (this.capLeft <= 0) {
      const c = this.captions.shift();
      if (c) {
        this.capWho.setText(c.who ?? '');
        this.capWho.setColor(c.who === 'Jin' || !c.who ? '#f0c040' : '#ff9090');
        this.capText.setText(c.text);
        this.capLeft = c.time;
      } else { this.capWho.setText(''); this.capText.setText(''); }
    }
    this.drawTouch();
    if (this.flash > 0) {
      this.flash -= dt;
      g.fillStyle(0xff0000, Math.max(0, this.flash)).fillRect(0, 0, W, H);
    }
  }
}
