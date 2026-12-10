import Phaser from 'phaser';
import { AUDIO, LEVEL_CAP_F, LEVEL_CAP_SPIRIT, TOUCH, WEAPONS } from '../config/balance';
import { audio } from '../audio/game';
import { touch } from '../core/touch';
import { bus } from '../core/events';
import { run } from '../core/RunState';
import { bar, H, panel, text, W } from './ui';
import { ATLAS, GUN_ART, PORTRAIT } from '../config/art';
import type { ActScene } from './ActScene';

/** LEAVE button for the Hunting Grounds (screen px). */
const LEAVE = { x: W - 120, y: 132, w: 180, h: 46 };
/** Pause button (screen px), left of the money panel. */
const PAUSE = { x: 1004, y: 40, r: 26 };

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
  private capAge = 0;
  private flash = 0;
  heat = 0;
  private unsub: (() => void)[] = [];

  constructor() { super('Hud'); }

  private shieldIcon!: Phaser.GameObjects.Image;
  private portrait!: Phaser.GameObjects.Image;
  private slotGuns: Phaser.GameObjects.Image[] = [];
  private slotNums: Phaser.GameObjects.Text[] = [];
  private skull!: Phaser.GameObjects.Image;

  create(): void {
    // The scene is rebuilt every act: drop references to the last act's (destroyed) objects.
    this.slotGuns = []; this.slotNums = []; this.pads = []; this.btnImgs = []; this.captions = [];
    this.g = this.add.graphics();
    const tStroke = { stroke: '#000000', strokeThickness: 4 };
    this.add.image(38, 38, ATLAS, 'icons/status_heart').setScale(1.1);
    this.shieldIcon = this.add.image(38, 70, ATLAS, 'icons/shields').setScale(0.9);
    this.hpText = text(this, 66, 29, '', 15, '#ffffff', { fontStyle: 'bold', ...tStroke });
    this.lvText = text(this, 66, 61, '', 15, '#80e8ff', { fontStyle: 'bold', ...tStroke });
    this.statText = text(this, 24, 92, '', 15, '#f0c040', { fontStyle: 'bold', ...tStroke, lineSpacing: 2 });
    this.moneyText = text(this, W - 30, 22, '', 17, '#f0c040', { align: 'right', fontStyle: 'bold', ...tStroke, lineSpacing: 3 }).setOrigin(1, 0);
    this.weaponText = text(this, touch.enabled ? 24 : 340, touch.enabled ? 214 : H - 44, '', 15, '#ffffff', { fontStyle: 'bold', ...tStroke });
    this.skull = this.add.image(W / 2 - 296, 37, ATLAS, 'ui/touch_icon_skull').setScale(0.42).setVisible(false);
    this.bossText = text(this, W / 2, 18, '', 17, '#ffb0b0', { fontStyle: 'bold', ...tStroke }).setOrigin(0.5, 0);
    this.objText = text(this, W / 2, 70, '', 17, '#ffffff', { align: 'center', fontStyle: 'bold', ...tStroke }).setOrigin(0.5, 0);
    const capY = touch.enabled ? 150 : H - 206;
    this.portrait = this.add.image(W / 2 - 384, capY + 44, ATLAS, 'chars/hero').setScale(2.2).setVisible(false);
    this.capWho = text(this, W / 2 - 330, capY + 10, '', 17, '#f0c040', { fontStyle: 'bold', ...tStroke }).setOrigin(0, 0);
    this.capText = text(this, W / 2 - 330, capY + 34, '', 19, '#ffffff', { ...tStroke, wordWrap: { width: 740 } }).setOrigin(0, 0);
    if (!touch.enabled) {
      for (let i = 0; i < 4; i++) {
        this.slotGuns.push(this.add.image(52 + i * 72, H - 44, ATLAS, GUN_ART.pump).setScale(2).setVisible(false));
        this.slotNums.push(text(this, 24 + i * 72, H - 76, `${i + 1}`, 13, '#c8c0a0', { fontStyle: 'bold' }));
      }
    }
    this.unsub = [
      bus.on('caption', (c) => {
        // Jin's lines interrupt; keep the queue short so captions stay timely.
        if (this.captions.length > 2) this.captions.shift();
        this.captions.push({ who: c.who, text: c.text, time: c.time ?? 3.2 });
      }),
      bus.on('bossBar', (b) => { this.boss = b; }),
      bus.on('objective', (o) => this.objText.setText(o.text)),
      bus.on('playerDamaged', (d) => { if (!d.blocked) this.flash = 0.25; }),
      bus.on('achievement', (a) => this.toast(a.name)),
    ];
    this.events.once('shutdown', () => { bus.emit('line', null); this.unsub.forEach((u) => u()); touch.move = null; touch.aim = null; });
    this.setupTouch();
    const act = this.scene.get('Act') as ActScene;
    LEAVE.y = touch.enabled ? 176 : 132;
    // Pause button: works with mouse and touch.
    const pg = this.add.graphics().setDepth(12);
    pg.fillStyle(0x15121c, 0.85).fillCircle(PAUSE.x, PAUSE.y, PAUSE.r);
    pg.lineStyle(2, 0xc89a3a, 0.9).strokeCircle(PAUSE.x, PAUSE.y, PAUSE.r);
    this.add.image(PAUSE.x, PAUSE.y, ATLAS, 'ui/touch_icon_pause').setDisplaySize(PAUSE.r * 1.1, PAUSE.r * 1.1).setDepth(13);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (Math.hypot(p.x - PAUSE.x, p.y - PAUSE.y) <= PAUSE.r + 8) (this.scene.get('Act') as ActScene).openPause();
    });
    if (act.hunt) {
      const lg = this.add.graphics();
      panel(lg, LEAVE.x - LEAVE.w / 2, LEAVE.y - LEAVE.h / 2, LEAVE.w, LEAVE.h, 0.9, 0x60c060);
      text(this, LEAVE.x, LEAVE.y, 'LEAVE (L)', 18, '#90e090', { fontStyle: 'bold' }).setOrigin(0.5);
      this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
        if (Math.abs(p.x - LEAVE.x) < LEAVE.w / 2 && Math.abs(p.y - LEAVE.y) < LEAVE.h / 2) act.leaveHunt();
      });
    }
  }

  /** Achievement pop-up. */
  private toast(name: string): void {
    const g = this.add.graphics().setDepth(20);
    panel(g, W / 2 - 230, 150, 460, 58, 0.95, 0xf0c040);
    const a = text(this, W / 2, 166, 'ACHIEVEMENT', 13, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5).setDepth(21);
    const b = text(this, W / 2, 190, name, 20, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5).setDepth(21);
    this.tweens.add({ targets: [g, a, b], alpha: 0, delay: 3200, duration: 600, onComplete: () => { g.destroy(); a.destroy(); b.destroy(); } });
  }

  private touchLabels: Phaser.GameObjects.Text[] = [];

  private setupTouch(): void {
    const b = TOUCH.dashButton; const sw = TOUCH.swapButton;
    this.touchLabels = [
      text(this, b.x, b.y, 'DASH', 18, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5).setDepth(11),
      text(this, sw.x, sw.y, 'GUN', 16, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5).setDepth(11),
    ];
    const inBtn = (p: Phaser.Input.Pointer, c: { x: number; y: number; r: number }) => Math.hypot(p.x - c.x, p.y - c.y) <= c.r + 10;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!touch.enabled || !p.wasTouch) return;
      if (Math.abs(p.x - LEAVE.x) < LEAVE.w / 2 && Math.abs(p.y - LEAVE.y) < LEAVE.h / 2 && (this.scene.get('Act') as ActScene).hunt) return;
      if (Math.hypot(p.x - PAUSE.x, p.y - PAUSE.y) <= PAUSE.r + 8) return;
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

  private pads: { pad: Phaser.GameObjects.Image; nub: Phaser.GameObjects.Image }[] = [];
  private btnImgs: Phaser.GameObjects.Image[] = [];

  private drawTouch(): void {
    const show = touch.enabled;
    if (show && !this.pads.length) {
      for (let i = 0; i < 2; i++) {
        this.pads.push({
          pad: this.add.image(0, 0, ATLAS, 'ui/touch_joystick_circle_pad_a').setDisplaySize(TOUCH.radius * 2, TOUCH.radius * 2).setDepth(10),
          nub: this.add.image(0, 0, ATLAS, 'ui/touch_joystick_circle_nub_a').setDisplaySize(TOUCH.radius * 0.9, TOUCH.radius * 0.9).setDepth(11),
        });
      }
      const b = TOUCH.dashButton; const sw = TOUCH.swapButton;
      this.btnImgs = [
        this.add.image(b.x, b.y, ATLAS, 'ui/touch_button_circle').setDisplaySize(b.r * 2, b.r * 2).setDepth(10).setAlpha(0.8),
        this.add.image(b.x, b.y - 8, ATLAS, 'ui/touch_icon_burst').setScale(0.4).setDepth(11),
        this.add.image(sw.x, sw.y, ATLAS, 'ui/touch_button_circle').setDisplaySize(sw.r * 2, sw.r * 2).setDepth(10).setAlpha(0.8),
        this.add.image(sw.x, sw.y - 4, ATLAS, GUN_ART.pump).setScale(1.6).setDepth(11),
      ];
      this.touchLabels.forEach((t, k) => t.setY((k === 0 ? b.y : sw.y) + (k === 0 ? 24 : 26)).setFontSize(13).setDepth(12));
    }
    this.touchLabels.forEach((t) => t.setVisible(show));
    if (!show) return;
    this.btnImgs[3]?.setFrame(GUN_ART[run.weapon]);
    const sticks = [touch.move, touch.aim];
    const ghosts = [[170, 560], [960, 560]];
    sticks.forEach((st, i) => {
      const { pad, nub } = this.pads[i];
      const ox = st ? st.ox : ghosts[i][0]; const oy = st ? st.oy : ghosts[i][1];
      let kx = ox; let ky = oy;
      if (st) {
        const dx = st.x - ox; const dy = st.y - oy; const d = Math.hypot(dx, dy); const k = d > TOUCH.radius ? TOUCH.radius / d : 1;
        kx = ox + dx * k; ky = oy + dy * k;
      }
      pad.setPosition(ox, oy).setAlpha(st ? 0.75 : 0.3).setTint(i === 1 ? 0xffb0a0 : 0xffffff);
      nub.setPosition(kx, ky).setAlpha(st ? 0.95 : 0.35).setTint(i === 1 ? 0xffb0a0 : 0xffffff);
    });
  }

  update(_t: number, dms: number): void {
    const dt = dms / 1000;
    const g = this.g;
    g.clear();
    // Status panel
    panel(g, 14, 12, 368, 72);
    const hpFrac = run.hp / run.maxHp;
    bar(g, 60, 26, 310, 20, hpFrac, hpFrac > 0.3 ? 0x3cc060 : 0xe04040);
    this.hpText.setText(`${Math.ceil(run.hp)} / ${run.maxHp}`);
    const p = run.progression;
    const hasB = run.passives.has('barrier') || run.barrier.layers > 0;
    bar(g, 60, 58, 310, 16, p.progress(), 0xf0c040);
    const cap = run.spiritGunner ? `${LEVEL_CAP_SPIRIT} Spirit Gunner` : `${LEVEL_CAP_F} F-rank`;
    this.lvText.setText(`Lv ${p.level} / ${cap}${hasB ? `    Barrier ${run.barrier.layers}` : ''}`).setColor('#ffffff');
    this.shieldIcon.setFrame(hasB ? 'icons/shields' : 'icons/status_might');
    const ps = run.passives;
    const lines: string[] = [];
    if (ps.has('damage')) lines.push(`DMG +${Math.round((ps.damageMult() - 1) * 100)}%`);
    if (ps.has('extension')) lines.push(`RANGE +${Math.round((ps.rangeMult() - 1) * 100)}%`);
    if (ps.has('agility')) lines.push(`SPEED +${Math.round((ps.speedMult() - 1) * 100)}%`);
    if (ps.sealed) lines.push('PASSIVES SEALED');
    this.statText.setText(lines.join('   ')).setPosition(24, 92);
    // Money panel
    panel(g, W - 236, 12, 222, 86);
    this.moneyText.setText(`${run.credits.toLocaleString()} cr\nScore ${run.score.points.toLocaleString()}\nKills ${run.score.kills}`);
    // Weapons
    if (!touch.enabled) {
      panel(g, 14, H - 86, 300, 76, 0.6);
      for (let i = 0; i < 4; i++) {
        const id = run.owned[i];
        const sel = id === run.weapon;
        g.fillStyle(sel ? 0x3a3020 : 0x000000, sel ? 0.9 : 0.4).fillRoundedRect(20 + i * 72, H - 80, 64, 64, 8);
        if (sel) g.lineStyle(2, 0xf0c040, 1).strokeRoundedRect(20 + i * 72, H - 80, 64, 64, 8);
        this.slotGuns[i].setVisible(!!id);
        if (id) this.slotGuns[i].setFrame(GUN_ART[id]).setAlpha(sel ? 1 : 0.55);
      }
      this.weaponText.setText(`${WEAPONS[run.weapon].name}${ps.has('infinite') ? '\nAMMO  \u221e' : ''}`);
    } else this.weaponText.setText(`${WEAPONS[run.weapon].name}${ps.has('infinite') ? '   AMMO \u221e' : ''}`);
    if (run.weapon === 'pump' && this.heat > 0) {
      const hx = touch.enabled ? 24 : 340; const hy = touch.enabled ? 244 : H - 58;
      bar(g, hx, hy, 160, 8, this.heat, this.heat >= 0.99 ? 0xff2020 : 0xff8020);
    }
    // Boss
    if (this.boss) {
      const f = Math.max(0, this.boss.hp / this.boss.maxHp);
      panel(g, W / 2 - 320, 10, 640, 52, 0.75, 0xa03040);
      bar(g, W / 2 - 270, 38, 580, 14, f, 0xd02848);
      g.lineStyle(2, 0xffffff, 0.8).lineBetween(W / 2 - 270 + 580 * 0.3, 34, W / 2 - 270 + 580 * 0.3, 56);
      this.bossText.setText(this.boss.name.toUpperCase()).setY(14);
      this.skull.setVisible(true);
      this.objText.setY(72);
    } else { this.bossText.setText(''); this.skull.setVisible(false); this.objText.setY(touch.enabled ? 100 : 16); }
    // Captions
    // Overlays (wheel, choice, cutscene) hold the caption queue so no line is lost behind them.
    const held = ['Wheel', 'Choice', 'Cine'].some((k) => this.scene.isActive(k));
    if (!held) { this.capLeft -= dt; this.capAge += dt; }
    // A spoken caption stays up until the voice is done (capped).
    // With more lines waiting, hold only a little past the caption's own time so barks stay near their moment.
    const holdMax = this.captions.length ? this.capLeft + this.capAge + AUDIO.captionQueueHold : AUDIO.lineHoldMax;
    const talking = !!this.capText.text && audio.voice.busy() && this.capAge < holdMax;
    if (this.capLeft <= 0 && !held && !talking) {
      const c = this.captions.shift();
      if (c) {
        const pf = c.who ? PORTRAIT[c.who] : undefined;
        this.portrait.setVisible(!!pf);
        if (pf) this.portrait.setFrame(pf);
        this.capWho.setText(c.who ?? '');
        this.capWho.setColor(c.who === 'Jin' || !c.who ? '#f0c040' : '#ff9090');
        this.capText.setText(c.text);
        this.capLeft = c.time;
        this.capAge = 0;
        bus.emit('line', { who: c.who, text: c.text });
      } else { this.capWho.setText(''); this.capText.setText(''); this.portrait.setVisible(false); }
    }
    if (this.capText.text) {
      const capY = touch.enabled ? 150 : H - 206;
      panel(g, W / 2 - 440, capY, 880, Math.max(88, this.capText.height + 48), 0.8);
      if (this.portrait.visible) { g.fillStyle(0x000000, 0.5).fillRoundedRect(W / 2 - 424, capY + 8, 80, 72, 8); }
    }
    this.drawTouch();
    if (this.flash > 0) {
      this.flash -= dt;
      g.fillStyle(0xff0000, Math.max(0, this.flash)).fillRect(0, 0, W, H);
    }
  }
}
