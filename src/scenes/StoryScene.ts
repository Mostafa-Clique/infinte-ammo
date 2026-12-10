// Story pages: an illustrated set (tiles + the cast standing in it) above a portrait dialogue box.
import Phaser from 'phaser';
import { flow } from '../core/flow';
import { bus } from '../core/events';
import { run } from '../core/RunState';
import type { StoryPage } from '../config/script';
import { button, H, panel, text, W } from './ui';
import { ATLAS, PORTRAIT } from '../config/art';

const COLORS: Record<string, string> = {
  Jin: '#f0c040', SYSTEM: '#40e0ff', 'Uncle Harlow': '#6aa0e0', Celeste: '#c0e8ff', 'Aunt Vera': '#a0a0e0',
  'Grave Warden': '#c060ff', Monument: '#e0d8b0', 'Director Malvane': '#d0d0f0', 'The Administrator': '#fffff0', 'Pharaoh Ankhet': '#e0c060', 'Brax Tolle': '#e09060',
};

interface SetArt { floor: string[]; wall: string[]; props: string[]; shade: number }
const SETS: Record<string, SetArt> = {
  mansion: { floor: ['tiles/temple_floor0', 'tiles/temple_floor1'], wall: ['tiles/temple_wall0', 'tiles/temple_wall1'], props: ['tiles/temple_statue_sword', 'tiles/temple_obelisk'], shade: 0x1a1420 },
  sewer: { floor: ['tiles/sewer_floor1', 'tiles/sewer_floor2', 'tiles/sewer_floor3'], wall: ['tiles/sewer_wall_slime0', 'tiles/sewer_wall_slime1', 'tiles/sewer_wall0'], props: ['tiles/sewer_sludge0'], shade: 0x0c140a },
  nest: { floor: ['tiles/nest_floor0', 'tiles/nest_floor1', 'tiles/nest_floor2'], wall: ['tiles/nest_wall0', 'tiles/nest_wall1'], props: ['tiles/nest_web_trap'], shade: 0x140a18 },
  factory: { floor: ['tiles/factory_floor0', 'tiles/factory_floor1', 'tiles/factory_floor2'], wall: ['tiles/factory_wall0', 'tiles/factory_wall1'], props: ['tiles/factory_crate', 'tiles/factory_container'], shade: 0x14100c },
  temple: { floor: ['tiles/temple_floor2', 'tiles/temple_floor3'], wall: ['tiles/temple_wall2', 'tiles/temple_wall3'], props: ['tiles/temple_statue', 'tiles/temple_pillar_broken', 'tiles/temple_sigil'], shade: 0x0c0c14 },
  ruins: { floor: ['tiles/ruins_floor0', 'tiles/ruins_floor1', 'tiles/ruins_floor2'], wall: ['tiles/ruins_wall0', 'tiles/ruins_wall1'], props: ['tiles/ruins_column', 'tiles/ruins_cat', 'tiles/ruins_tomb'], shade: 0x18120a },
  vault: { floor: ['tiles/vault_floor0', 'tiles/vault_floor1', 'tiles/vault_floor2'], wall: ['tiles/vault_wall0', 'tiles/vault_wall1'], props: ['tiles/vault_angel', 'tiles/vault_crystal'], shade: 0x0a1418 },
  armory: { floor: ['tiles/armory_floor0', 'tiles/armory_floor1', 'tiles/armory_floor2'], wall: ['tiles/armory_wall0', 'tiles/armory_wall1'], props: ['tiles/armory_statue', 'tiles/armory_archer'], shade: 0x12121a },
  rift: { floor: ['tiles/rift_floor0', 'tiles/rift_floor1', 'tiles/rift_floor2'], wall: ['tiles/rift_wall0', 'tiles/rift_wall1'], props: ['tiles/rift_idol'], shade: 0x1a0808 },
  debug: { floor: ['tiles/debug_floor0', 'tiles/debug_floor1', 'tiles/debug_floor2'], wall: ['tiles/debug_wall0', 'tiles/debug_wall1'], props: ['tiles/debug_glitch'], shade: 0x081008 },
  heaven: { floor: ['tiles/heaven_floor0', 'tiles/heaven_floor1', 'tiles/heaven_floor2'], wall: ['tiles/heaven_wall0', 'tiles/heaven_wall1'], props: ['tiles/heaven_hero'], shade: 0x1a1608 },
  hall: { floor: ['tiles/factory_floor_mesh0', 'tiles/factory_floor_mesh1'], wall: ['tiles/factory_wall0', 'tiles/temple_wall0'], props: ['tiles/temple_sigil', 'tiles/temple_obelisk'], shade: 0x10121a },
};
const STAGE_H = 420;   // the illustrated area above the dialogue box
const FEET_Y = 398;
const NOT_ON_STAGE = new Set(['SYSTEM', 'Association', 'All recruiters', 'Announcer', 'Monument']);

export class StoryScene extends Phaser.Scene {
  private pages: StoryPage[] = [];
  private set = 'mansion';
  private i = 0;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private cast = new Map<string, Phaser.GameObjects.Image>();
  private locked = false;
  private done = false;

  constructor() { super('Story'); }

  init(data: { pages: StoryPage[]; set?: string }): void {
    this.pages = data.pages;
    this.set = data.set ?? 'mansion';
    this.i = 0;
    this.done = false;
    this.cast = new Map();
  }

  create(): void {
    this.cameras.main.setBackgroundColor(this.pages[0]?.bg ?? 0x101018);
    bus.emit('mood', { mood: 'story' });
    bus.emit('upcoming', this.pages.map((p) => ({ who: p.who, text: p.voice ?? p.text })));
    this.paintSet();
    this.input.keyboard?.on('keydown-E', () => this.advance());
    this.input.keyboard?.on('keydown-SPACE', () => this.advance());
    this.input.keyboard?.on('keydown-ENTER', () => this.advance());
    this.input.on('pointerdown', () => this.advance());
    this.cameras.main.fadeIn(350);
    this.show();
  }

  /** Tiles, props, shading, then everyone who speaks in this scene, standing on the floor. */
  private paintSet(): void {
    const art = SETS[this.set] ?? SETS.mansion;
    let seed = this.set.length * 97 + this.pages.length * 13;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let y = 0; y < STAGE_H; y += 64) {
      for (let x = 0; x < W; x += 64) {
        const wall = y < 128;
        const list = wall ? art.wall : art.floor;
        this.add.image(x + 32, y + 32, ATLAS, list[Math.floor(rnd() * list.length)]).setScale(2);
      }
    }
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRect(0, 120, W, 14); // wall base shadow
    for (let i = 0; i < 4; i++) {
      const px = 120 + i * 340 + rnd() * 80;
      this.add.image(px, 108, ATLAS, art.props[i % art.props.length]).setScale(2.5).setOrigin(0.5, 1).setAlpha(0.9);
    }
    // Mood: darken the edges and the top, keep the floor where the cast stands readable.
    g.fillStyle(art.shade, 0.45).fillRect(0, 0, W, STAGE_H);
    for (let i = 0; i < 8; i++) g.fillStyle(0x000000, 0.06).fillRect(0, 0, W, 16 * (8 - i));
    for (let i = 0; i < 8; i++) { g.fillStyle(0x000000, 0.07).fillRect(0, 0, 18 * (8 - i), STAGE_H); g.fillRect(W - 18 * (8 - i), 0, 18 * (8 - i), STAGE_H); }
    g.fillStyle(0x000000, 0.8).fillRect(0, STAGE_H, W, H - STAGE_H);

    // Cast: Jin on the left, everyone else on the right facing him.
    const names: string[] = [];
    for (const p of this.pages) {
      const who = p.who ?? '';
      if (!who || NOT_ON_STAGE.has(who) || who.includes('(radio)') || names.includes(who) || !PORTRAIT[who]) continue;
      names.push(who);
    }
    const others = names.filter((n) => n !== 'Jin');
    const place = (who: string, x: number, flip: boolean) => {
      this.add.image(x, FEET_Y + 4, 'shadow').setScale(2.2, 1.4).setAlpha(0.8);
      const img = this.add.image(x, FEET_Y, ATLAS, PORTRAIT[who]).setScale(5).setOrigin(0.5, 0.95).setFlipX(flip).setAlpha(0.5);
      this.cast.set(who, img);
    };
    if (names.includes('Jin') || this.pages.some((p) => p.who === 'Jin')) place('Jin', 250, false);
    others.slice(0, 4).forEach((who, k) => place(who, 1040 - k * 170, true));
  }

  private show(): void {
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const p = this.pages[this.i];
    if (!p) {
      if (!this.done) { this.done = true; bus.emit('line', null); this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => flow.next(this)); }
      return;
    }
    const who = p.who ?? '';
    bus.emit('line', { who: p.who, text: p.voice ?? p.text });
    // Spotlight the speaker.
    for (const [name, img] of this.cast) {
      this.tweens.killTweensOf(img);
      const on = name === who;
      img.setAlpha(on ? 1 : 0.45).setScale(on ? 5.3 : 5).setY(FEET_Y);
      if (on) this.tweens.add({ targets: img, y: FEET_Y - 6, duration: 180, yoyo: true, repeat: 1 });
    }
    const color = COLORS[who] ?? '#ffffff';
    const g = this.add.graphics();
    if (who === 'SYSTEM') {
      bus.emit('ui', { kind: 'land' });
      // The System talks as a hologram over the scene.
      g.fillStyle(0x40e0ff, 0.08).fillRect(0, 0, W, STAGE_H);
      panel(g, W / 2 - 260, 120, 520, 120, 0.85, 0x40e0ff);
      this.objs.push(text(this, W / 2, 150, 'SYSTEM', 30, '#40e0ff', { fontStyle: 'bold' }).setOrigin(0.5));
      this.objs.push(text(this, W / 2, 200, 'DING!', 22, '#c0f8ff', { fontStyle: 'bold' }).setOrigin(0.5));
    }
    // The box fits the line: name, then the text with even padding, anchored above the bottom edge.
    const pf = PORTRAIT[who];
    const tx = pf ? 262 : 96;
    const name = text(this, tx, 0, who, 26, color, { fontStyle: 'bold' });
    const body = text(this, tx, 0, p.text, 24, who === 'Jin' ? '#f8e8b0' : '#ffffff', { wordWrap: { width: W - tx - 110 }, lineSpacing: 8 });
    const pad = 26;
    const inner = Math.max(pf ? 170 : 120, name.height + 14 + body.height);
    const boxH = inner + pad * 2;
    const boxY = H - 28 - boxH;
    panel(g, 50, boxY, W - 100, boxH, 0.92);
    name.setY(boxY + pad);
    body.setY(boxY + pad + name.height + 14);
    if (pf) {
      const ph = Math.min(inner, 200);
      g.fillStyle(0x000000, 0.55).fillRoundedRect(74, boxY + pad, 168, ph, 12);
      g.lineStyle(2, 0xc89a3a, 0.7).strokeRoundedRect(74, boxY + pad, 168, ph, 12);
      this.objs.push(this.add.image(158, boxY + pad + ph / 2, ATLAS, pf).setScale(Math.min(5, (ph - 20) / 32)));
    }
    this.objs.unshift(g);
    this.objs.push(name, body);
    this.locked = !!p.choices;
    if (p.choices) {
      const shade = this.add.rectangle(W / 2, STAGE_H / 2, W, STAGE_H, 0x000000, 0.55);
      this.objs.push(shade);
      p.choices.forEach((c, k) => {
        const b = button(this, W / 2, 140 + k * 70, c.label, () => {
          run.flags[c.flag] = true;
          this.locked = false;
          this.time.delayedCall(10, () => this.advance());
        }, 640);
        this.objs.push(b.bg, b.t);
      });
    } else {
      this.objs.push(text(this, W - 76, H - 44, 'click / E', 14, '#777777').setOrigin(1, 0.5));
    }
  }

  advance(): void {
    if (this.locked || this.done) return;
    this.i += 1;
    this.show();
  }
}
