// One act of gameplay: arena, player, bullets, enemies, and the act script (acts.ts) driving it.
import Phaser from 'phaser';
import { ARENAS, type Arena, type Rect } from '../config/arenas';
import { BEAT_PAUSE,
  BOSS, CAMERA_ZOOM, ENEMIES, GRIND, M, PASSIVE_NUM, PLAYER, POISON, SLOW, STEALTH, STORM, TOUCH, WEAPONS,
  type EnemyKind, type WeaponId,
} from '../config/balance';
import { bus } from '../core/events';
import { flow } from '../core/flow';
import { isHeld } from '../core/heldKeys';
import { run } from '../core/RunState';
import { portraitPhone, stickVector, touch } from '../core/touch';
import { Enemy } from '../entities/Enemy';
import { isSoloClaim, resolveHit } from '../systems/Combat';
import { Cooldown } from '../systems/Cooldown';
import { FlowField } from '../systems/FlowField';
import { Heat } from '../systems/Heat';
import { PASSIVES } from '../systems/Passives';
import { actScale, scaledCount, type ActScale } from '../systems/PowerCurve';
import { ACT_SCRIPTS, PASSIVE_LINES, huntScript } from './acts';
import { ARENA_ART, ATLAS, ENEMY_ART, GUN_ART, HERO_FRAME, HERO_SCALE, PROJECTILE_ART } from '../config/art';
import type { HudScene } from './HudScene';
import type { CineData, CineLine } from './CineScene';
import type { PauseData } from './PauseScene';
import { H, tex, text, W } from './ui';

const K = Phaser.Input.Keyboard.KeyCodes;

interface Bullet { x: number; y: number; vx: number; vy: number; dmg: number; left: number; pierce: boolean; warp: boolean; hit: Set<number>; sprite: Phaser.GameObjects.Image; dead: boolean }
interface Shot { x: number; y: number; vx: number; vy: number; r: number; dmg: number; slows: boolean; sprite: Phaser.GameObjects.Image; life: number }
interface Npc { x: number; y: number; sprite: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text; tx?: number; ty?: number; speed: number; orbit?: Enemy; angle: number }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; img: Phaser.GameObjects.Image }
interface DmgNum { t: Phaser.GameObjects.Text; life: number }
interface Barrel { x: number; y: number; img: Phaser.GameObjects.Image; alive: boolean }

export class ActScene extends Phaser.Scene {
  act = 1;
  arena!: Arena;
  t = 0;
  px = 0; py = 0;
  aimX = 0; aimY = 0;
  enemies: Enemy[] = [];
  bullets: Bullet[] = [];
  shots: Shot[] = [];
  npcs: Npc[] = [];
  barrels: Barrel[] = [];
  particles: Particle[] = [];
  nums: DmgNum[] = [];
  heat = new Heat();
  fireCd = 0;
  dashCd = new Cooldown(PLAYER.dashCooldown);
  dashT = 0; dashVX = 0; dashVY = 0;
  private dashHit = new Set<number>();
  private flowField!: FlowField;
  private flowT = 0;
  meleeCd = new Cooldown(PASSIVE_NUM.meleeCooldown);
  invuln = 0;
  slowT = 0;
  poisonT = 0;
  storm = false;
  stormRate = STORM.drainMin;
  stormRateT = 0;
  stormT = 0;
  forcedWeapon: WeaponId | null = null;
  playerSprite!: Phaser.GameObjects.Image;
  playerShadow!: Phaser.GameObjects.Image;
  gunSprite!: Phaser.GameObjects.Image;
  percRing!: Phaser.GameObjects.Image;
  barrierRing!: Phaser.GameObjects.Image;
  fx!: Phaser.GameObjects.Graphics;
  stormOverlay?: Phaser.GameObjects.Rectangle;
  private checks: { fn: () => boolean; res: () => void }[] = [];
  private dead = false;
  private finished = false;
  private killLines = new Set<number>();
  private numIdx = 0;
  onEnemyKilled: ((e: Enemy) => void) | null = null;
  /** True while a cutscene or chapter card plays: the simulation (and script time) is frozen. */
  cine = false;
  /** Hunting Grounds trip (farming), not a story act. */
  hunt = false;
  /** Book Two power curve for this act (1x before Act 7). */
  level: ActScale = { hp: 1, damage: 1, density: 1, layers: 1 };
  huntKills = 0;
  huntCredits = 0;
  /** HP lost this act (for no-damage achievements). */
  hpLost = 0;
  private lastHp = 0;

  constructor() { super('Act'); }

  init(data: { act: number; hunt?: boolean }): void {
    this.act = data.act;
    this.hunt = !!data.hunt;
    this.huntKills = 0; this.huntCredits = 0; this.hpLost = 0;
    this.arena = ARENAS[this.act];
    this.level = actScale(this.act);
    this.t = 0;
    this.enemies = []; this.bullets = []; this.shots = []; this.npcs = []; this.barrels = []; this.particles = []; this.nums = [];
    this.checks = []; this.decals = []; this.dead = false; this.finished = false; this.storm = false; this.forcedWeapon = null;
    this.heat = new Heat(); this.flowT = 0; this.fireCd = 0; this.invuln = 0; this.slowT = 0; this.poisonT = 0; this.dashT = 0;
    this.onEnemyKilled = null;
    this.cine = false;
    this.killLines = new Set();
  }

  create(): void {
    run.act = this.act;
    if (!this.hunt) run.checkpoint();
    else run.flags.farmed = true;
    run.hp = run.maxHp;
    this.lastHp = run.hp;
    const a = this.arena;
    this.cameras.main.setBackgroundColor(0x050505);
    this.cameras.main.setBounds(-200, -200, a.w + 400, a.h + 400);
    this.cameras.main.setZoom(CAMERA_ZOOM);
    this.drawArena();
    for (const b of a.barrels) {
      this.barrels.push({ x: b[0], y: b[1], alive: true, img: this.add.image(b[0], b[1], 'barrel').setDepth(1.5) });
    }
    this.flowField = new FlowField(a.w, a.h, M, a.walls, 10);
    // Player
    [this.px, this.py] = a.start;
    this.percRing = this.add.image(this.px, this.py, tex(this, 'ring', 0x40e0ff)).setAlpha(0.12);
    this.barrierRing = this.add.image(this.px, this.py, tex(this, 'ring', 0x40e0ff)).setAlpha(0).setScale(22 / 32);
    this.playerShadow = this.add.image(this.px, this.py, 'shadow').setScale(0.55).setDepth(1.6);
    this.gunSprite = this.add.image(this.px, this.py, ATLAS, GUN_ART[run.weapon]).setOrigin(0.25, 0.6).setDepth(3.1);
    this.playerSprite = this.add.image(this.px, this.py, ATLAS, HERO_FRAME).setScale(HERO_SCALE).setOrigin(0.5, 0.6).setDepth(3);
    this.fx = this.add.graphics().setDepth(5);
    this.cameras.main.startFollow(this.playerSprite, true, 0.15, 0.15);
    // Input
    this.input.mouse?.disableContextMenu();
    const kb = this.input.keyboard!;
    const slots = ['ONE', 'TWO', 'THREE', 'FOUR'];
    slots.forEach((k, i) => kb.on(`keydown-${k}`, () => this.selectWeapon(i)));
    kb.on('keydown-SPACE', () => this.dash());
    kb.on('keydown-L', () => this.leaveHunt());
    kb.on('keydown-ESC', () => this.openPause());
    kb.on('keydown-P', () => this.openPause());
    // Switching tabs or apps pauses the fight.
    const away = () => this.openPause();
    this.game.events.on('blur', away);
    this.game.events.on('hidden', away);
    this.events.once('shutdown', () => { this.game.events.off('blur', away); this.game.events.off('hidden', away); });
    kb.on('keydown-Q', () => this.selectWeapon((run.owned.indexOf(run.weapon) + 1) % run.owned.length));
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      const i = run.owned.indexOf(run.weapon);
      this.selectWeapon((i + (dy > 0 ? 1 : -1) + run.owned.length) % run.owned.length);
    });
    // HUD
    this.scene.launch('Hud');
    this.scene.bringToTop('Hud');
    bus.emit('bossBar', null);
    bus.emit('mood', { mood: 'fight' });
    bus.emit('objective', { text: a.name });
    this.events.once('shutdown', () => {
      this.checks = [];
      bus.emit('line', null); // a caption still talking stops here, before the next scene's first line
      for (const k of ['Wheel', 'Cine', 'Choice', 'Pause']) if (this.scene.isActive(k) || this.scene.isPaused(k)) this.scene.stop(k);
      this.scene.stop('Hud');
    });
    // Script
    const script = this.hunt ? huntScript : ACT_SCRIPTS[this.act];
    script(this).then(() => (this.hunt ? this.leaveHunt() : this.complete())).catch((e) => { if (e !== 'cancel') console.error(e); });
  }

  /** Paint floor, sludge, walls and props once into a canvas texture (one draw call, works in every renderer). */
  private drawArena(): void {
    const a = this.arena; const art = ARENA_ART[this.act];
    const key = `arena-${this.act}`;
    if (!this.textures.exists(key)) {
      const ct = this.textures.createCanvas(key, a.w, a.h)!;
      const ctx = ct.getContext();
      ctx.imageSmoothingEnabled = false;
      const draw = (frame: string, x: number, y: number, w = 32, h = 32) => {
        const f = this.textures.getFrame(ATLAS, frame);
        ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, x, y, w, h);
      };
      let seed = this.act * 9973;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let y = 0; y < a.h; y += 32) for (let x = 0; x < a.w; x += 32) draw(art.floors[Math.floor(rnd() * art.floors.length)], x, y);
      if (art.pool) {
        for (const p of a.pools) {
          ctx.save(); ctx.beginPath(); ctx.rect(p[0], p[1], p[2], p[3]); ctx.clip();
          for (let y = p[1]; y < p[1] + p[3]; y += 32) for (let x = p[0]; x < p[0] + p[2]; x += 32) draw(art.pool, x, y);
          ctx.restore();
          ctx.strokeStyle = 'rgba(20,40,0,0.8)'; ctx.lineWidth = 3; ctx.strokeRect(p[0], p[1], p[2], p[3]);
        }
      }
      for (let i = 0; i < art.propCount; i++) {
        const x = Math.floor(rnd() * (a.w - 32)); const y = Math.floor(rnd() * (a.h - 32));
        if (!this.inWall(x + 16, y + 16)) { ctx.globalAlpha = 0.85; draw(art.props[Math.floor(rnd() * art.props.length)], x, y); ctx.globalAlpha = 1; }
      }
      for (const w of a.walls) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(w[0] + 6, w[1] + 10, w[2], w[3]);
        ctx.save(); ctx.beginPath(); ctx.rect(w[0], w[1], w[2], w[3]); ctx.clip();
        let k = 0;
        for (let y = w[1]; y < w[1] + w[3]; y += 32) for (let x = w[0]; x < w[0] + w[2]; x += 32) draw(art.walls[(k++) % art.walls.length], x, y);
        ctx.restore();
        ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 3; ctx.strokeRect(w[0] + 1.5, w[1] + 1.5, w[2] - 3, w[3] - 3);
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(w[0] + 3, w[1] + 3, w[2] - 6, 3);
      }
      // Edge vignette so the arena reads as a room.
      const gr = ctx.createRadialGradient(a.w / 2, a.h / 2, Math.min(a.w, a.h) * 0.35, a.w / 2, a.h / 2, Math.max(a.w, a.h) * 0.75);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, a.w, a.h);
      ct.refresh();
      ct.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    this.add.image(0, 0, key).setOrigin(0).setDepth(0);
    const edge = this.add.graphics().setDepth(1);
    edge.lineStyle(10, 0x000000, 1).strokeRect(-5, -5, a.w + 10, a.h + 10);
    edge.lineStyle(3, 0xc89a3a, 0.5).strokeRect(-1, -1, a.w + 2, a.h + 2);
  }

  // ---------- Script API ----------

  until(fn: () => boolean): Promise<void> {
    return new Promise((res) => this.checks.push({ fn, res }));
  }

  wait(sec: number): Promise<void> {
    const end = this.t + sec;
    return this.until(() => this.t >= end);
  }

  cleared(): Promise<void> {
    return this.until(() => this.enemies.every((e) => !e.alive || e.kind === 'uncle'));
  }

  say(who: string | undefined, line: string, time = 3.2): void {
    bus.emit('caption', { who, text: line, time });
  }

  objective(s: string): void { bus.emit('objective', { text: s }); }

  /** A movie moment: letterbox, portrait dialogue, camera moves to each line's focus. Everything else freezes. */
  cut(lines: CineLine[]): Promise<void> { return this.runCine({ lines }); }

  /** A chapter title card between plots of the same act. */
  chapter(title: string, sub?: string): Promise<void> { return this.runCine({ lines: [], card: { title, sub } }); }

  private async runCine(d: { lines: CineLine[]; card?: { title: string; sub?: string } }): Promise<void> {
    // Never stack on the wheel: let level-up spins finish first.
    await this.until(() => !run.pendingWheel.length && !this.scene.isActive('Wheel'));
    if (this.dead || this.finished) return;
    return new Promise((res) => {
      this.cine = true;
      this.scene.setVisible(false, 'Hud');
      const cam = this.cameras.main;
      let moved = false;
      this.scene.launch('Cine', {
        ...d,
        onLine: (l: CineLine) => {
          if (!l.focus) return;
          moved = true;
          cam.stopFollow();
          cam.pan(l.focus.x, l.focus.y, 700, 'Sine.easeInOut', true);
        },
        onDone: () => {
          const back = () => {
            cam.startFollow(this.playerSprite, true, 0.15, 0.15);
            this.cine = false;
            if (!this.dead && !this.finished) this.scene.setVisible(true, 'Hud');
            res();
          };
          if (moved) cam.pan(this.px, this.py, 450, 'Sine.easeInOut', true, (_c: unknown, p: number) => { if (p >= 1) back(); });
          else back();
        },
      } satisfies CineData);
      this.scene.bringToTop('Cine');
    });
  }

  /** A short breather after a beat, so plots do not run into each other. */
  beat(sec = BEAT_PAUSE): Promise<void> { return this.wait(sec); }

  spawn(kind: EnemyKind, x?: number, y?: number, hpScale = 1): Enemy {
    let sx = x; let sy = y;
    if (sx === undefined || sy === undefined) [sx, sy] = this.edgePoint();
    const def = ENEMIES[kind];
    const art = ENEMY_ART[kind];
    const img = this.add.image(sx, sy, ATLAS, art.frame).setScale(art.scale).setOrigin(0.5, 0.6).setDepth(2);
    const e = new Enemy(kind, sx, sy, img, hpScale * this.level.hp);
    e.dmgScale = this.level.damage;
    e.shadow = this.add.image(sx, sy, 'shadow').setScale(art.scale * 0.5).setDepth(1.6);
    if (kind === 'clone') img.setAlpha(0.6);
    if (kind === 'echo') img.setAlpha(0.75);
    if (def.boss || ['twin', 'crow', 'bodyguard', 'uncle', 'elite'].includes(kind)) {
      e.label = text(this, sx, sy - art.scale * 20 - 10, def.name, 14, def.boss ? '#ff9090' : '#dddddd', { stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(6);
    }
    if (def.boss) {
      e.vitalSprite = this.add.image(sx, sy, tex(this, 'circle', 0xff40ff)).setScale(BOSS.vitalRadius / 32).setDepth(3).setVisible(false);
      e.vitalT = BOSS.vitalOffTime * Math.random();
    }
    if (def.behaviour === 'stealth') e.mark = this.add.image(sx, sy, tex(this, 'ring', 0xff3040)).setScale((def.radius + 6) / 32).setDepth(3).setVisible(false);
    if (kind === 'target') e.hopT = 0;
    this.enemies.push(e);
    return e;
  }

  /** An enemy count scaled by this act's density. */
  n(count: number): number { return scaledCount(count, this.level); }

  /** Spawn `count` enemies over time; resolves when all have spawned. */
  async stream(kind: EnemyKind, count: number, perSec: number, at?: () => [number, number]): Promise<void> {
    for (let i = 0; i < count; i++) {
      const p = at?.();
      this.spawn(kind, p?.[0], p?.[1]);
      await this.wait(1 / perSec);
    }
  }

  /** Spawn a random mix of kinds over time, with an HP scale (Hunting Grounds). */
  async streamMix(kinds: EnemyKind[], count: number, perSec: number, hpScale = 1): Promise<void> {
    for (let i = 0; i < count; i++) {
      this.spawn(kinds[Math.floor(Math.random() * kinds.length)], undefined, undefined, hpScale);
      await this.wait(1 / perSec);
    }
  }

  npc(name: string, x: number, y: number, frame: string): Npc {
    const sprite = this.add.image(x, y, ATLAS, frame).setScale(1.25).setOrigin(0.5, 0.6).setDepth(2);
    const label = text(this, x, y - 30, name, 13, '#c0ffc0', { stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(6);
    const n: Npc = { x, y, sprite, label, speed: 3 * M, angle: Math.random() * 6.28 };
    this.npcs.push(n);
    return n;
  }

  removeNpc(n: Npc): void {
    n.sprite.destroy(); n.label.destroy();
    this.npcs = this.npcs.filter((o) => o !== n);
  }

  bossBar(e: Enemy | null): void { this.trackedBoss = e; if (!e) bus.emit('bossBar', null); }
  private trackedBoss: Enemy | null = null;

  /** Multiple choice overlay; resolves with the picked index. */
  ask(prompt: string, note: string | undefined, options: string[]): Promise<number> {
    return new Promise((res) => {
      this.scene.pause();
      this.scene.launch('Choice', { prompt, note, options, onPick: (i: number) => { this.scene.resume(); res(i); } });
      this.scene.bringToTop('Choice');
    });
  }

  flashBanner(title: string, sub: string): void {
    const a = text(this, W / 2, H / 2 - 60, title, 48, '#d0e8ff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setScrollFactor(0).setDepth(30);
    const b = text(this, W / 2, H / 2, sub, 20, '#ffffff', { stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setScrollFactor(0).setDepth(30);
    this.cameras.main.flash(600, 220, 230, 255);
    this.tweens.add({ targets: [a, b], alpha: 0, delay: 3500, duration: 800, onComplete: () => { a.destroy(); b.destroy(); } });
  }

  startStorm(): void {
    this.storm = true;
    this.stormOverlay = this.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x801010, 0.22).setScrollFactor(0).setDepth(8);
  }

  stopStorm(): void {
    this.storm = false;
    this.stormOverlay?.destroy();
  }

  alive(kind?: EnemyKind): number {
    return this.enemies.filter((e) => e.alive && (!kind || e.kind === kind)).length;
  }

  // ---------- Loop ----------

  update(_time: number, dms: number): void {
    if (this.dead || this.finished) return;
    if (portraitPhone()) { touch.move = null; touch.aim = null; return; }
    const dt = Math.min(0.05, dms / 1000);
    if (this.cine) {
      // Frozen world: no script time, no AI, no damage. Only idle visuals.
      this.updateNpcs(dt);
      for (const e of this.enemies) if (e.alive) this.placeSprite(e, 0, dt);
      this.updateFx(dt);
      return;
    }
    this.t += dt;
    // Script checks
    if (this.checks.length) {
      const due = this.checks.filter((c) => c.fn());
      if (due.length) {
        this.checks = this.checks.filter((c) => !due.includes(c));
        due.forEach((c) => c.res());
      }
    }
    if (run.pendingWheel.length) { this.openWheel(); return; }
    this.updatePlayer(dt);
    this.updateBullets(dt);
    this.flowT -= dt;
    if (this.flowT <= 0) { this.flowT = 0.2; this.flowField.update(this.px, this.py); }
    this.updateEnemies(dt);
    this.updateShots(dt);
    this.updateNpcs(dt);
    this.updateMelee(dt);
    this.updateHazards(dt);
    this.updateFx(dt);
    if (this.trackedBoss) {
      const b = this.trackedBoss;
      bus.emit('bossBar', { name: b.def.name, hp: b.hp, maxHp: b.maxHp });
      if (!b.alive) this.bossBar(null);
    }
    (this.scene.get('Hud') as HudScene).heat = this.heat.value;
    if (run.hp < this.lastHp) this.hpLost += this.lastHp - run.hp;
    this.lastHp = run.hp;
    if (run.hp <= 0) this.die();
  }

  private openWheel(): void {
    const queue = [...run.pendingWheel];
    run.pendingWheel = [];
    this.scene.pause();
    this.scene.launch('Wheel', {
      queue,
      onDone: () => {
        this.scene.resume();
        const last = queue[queue.length - 1];
        const line = PASSIVE_LINES[last];
        if (line) this.say('Jin', line, 4);
      },
    });
    this.scene.bringToTop('Wheel');
  }

  private currentWeapon(): WeaponId { return this.forcedWeapon ?? run.weapon; }

  selectWeapon(i: number): void {
    if (this.forcedWeapon) return;
    const id = run.owned[i];
    if (id) { run.weapon = id; bus.emit('weaponChanged', { id }); }
  }

  dash(): void {
    if (!this.dashCd.ready() || this.dead) return;
    let dx = 0; let dy = 0;
    if (isHeld(K.A)) dx -= 1; if (isHeld(K.D)) dx += 1; if (isHeld(K.W)) dy -= 1; if (isHeld(K.S)) dy += 1;
    const mv = stickVector(touch.move);
    if (mv.mag > 0) { dx += mv.x; dy += mv.y; }
    if (!dx && !dy) { dx = this.aimX - this.px; dy = this.aimY - this.py; }
    const l = Math.hypot(dx, dy) || 1;
    const sp = PLAYER.dashDistance / PLAYER.dashTime;
    this.dashVX = (dx / l) * sp; this.dashVY = (dy / l) * sp;
    this.dashT = PLAYER.dashTime;
    this.dashHit.clear();
    this.dashCd.trigger();
    this.invuln = Math.max(this.invuln, PLAYER.dashTime + 0.05);
    bus.emit('dash', {});
  }

  private updatePlayer(dt: number): void {
    const p = this.input.activePointer;
    let wantFire = false;
    if (touch.enabled) {
      if (touch.dashQueued) { touch.dashQueued = false; this.dash(); }
      if (touch.switchQueued) { touch.switchQueued = false; this.selectWeapon((run.owned.indexOf(run.weapon) + 1) % run.owned.length); }
      const av = stickVector(touch.aim);
      if (touch.aim) {
        wantFire = true;
        if (av.mag > TOUCH.aimDeadZoneMag) { this.aimX = this.px + (av.x / av.mag) * TOUCH.aimDistance; this.aimY = this.py + (av.y / av.mag) * TOUCH.aimDistance; }
        else {
          const t = this.nearestTarget();
          if (t) { const v = t.vitalOn ? t.vitalPoint() : t; this.aimX = v.x; this.aimY = v.y; }
        }
      }
    } else {
      const wp = this.cameras.main.getWorldPoint(p.x, p.y);
      this.aimX = wp.x; this.aimY = wp.y;
      wantFire = p.isDown && p.leftButtonDown();
    }
    this.dashCd.update(dt);
    if (this.invuln > 0) this.invuln -= dt;
    if (this.slowT > 0) this.slowT -= dt;
    let vx = 0; let vy = 0;
    if (this.dashT > 0) {
      this.dashT -= dt;
      vx = this.dashVX; vy = this.dashVY;
      if (run.passives.has('mastery')) {
        for (const e of this.enemies) {
          if (e.alive && !e.invulnerable && !this.dashHit.has(e.id) && Math.hypot(e.x - this.px, e.y - this.py) < e.radius + 24) {
            this.dashHit.add(e.id);
            this.damageEnemy(e, PASSIVE_NUM.dashDamage * run.passives.meleeMult() * run.passives.damageMult(), false, true);
          }
        }
      }
    } else {
      if (isHeld(K.A)) vx -= 1; if (isHeld(K.D)) vx += 1; if (isHeld(K.W)) vy -= 1; if (isHeld(K.S)) vy += 1;
      const l = Math.hypot(vx, vy);
      const mv = stickVector(touch.move);
      if (l === 0 && mv.mag > 0) { vx = mv.x; vy = mv.y; }
      const l2 = Math.hypot(vx, vy);
      if (l2 > 0) {
        const sp = PLAYER.speed * run.passives.speedMult() * run.gear.mult('speed') * (this.slowT > 0 ? SLOW.mult : 1);
        const k = l > 0 ? 1 / l : 1; // keyboard: unit speed; stick: analog
        vx = vx * k * sp; vy = vy * k * sp;
      }
    }
    this.px += vx * dt; this.py += vy * dt;
    [this.px, this.py] = this.collide(this.px, this.py, PLAYER.radius);
    this.playerSprite.setPosition(this.px, this.py).setAlpha(this.invuln > 0 && this.dashT <= 0 ? 0.6 : 1);
    if (this.slowT > 0) this.playerSprite.setTint(0xa0d0ff); else if (this.poisonT > 0) this.playerSprite.setTint(0x90ff60); else this.playerSprite.clearTint();
    // Aim (Instinctive Shot snaps to the nearest enemy, or its vital spot)
    let ax = this.aimX; let ay = this.aimY;
    if (run.spiritGunner) {
      let best: Enemy | null = null; let bd = 110;
      for (const e of this.enemies) {
        if (!e.alive || e.invulnerable) continue;
        const d = Math.hypot(e.x - ax, e.y - ay);
        if (d < bd) { bd = d; best = e; }
      }
      if (best) {
        if (best.vitalOn) { const v = best.vitalPoint(); ax = v.x; ay = v.y; } else { ax = best.x; ay = best.y; }
      }
    }
    const ang = Math.atan2(ay - this.py, ax - this.px);
    const left = Math.cos(ang) < 0;
    this.playerSprite.setFlipX(left).setDepth(3 + this.py / 10000);
    this.playerShadow.setPosition(this.px, this.py + 8);
    this.gunSprite.setFrame(GUN_ART[this.currentWeapon()]).setPosition(this.px + (left ? -4 : 4), this.py + 2).setRotation(ang).setFlipY(left).setScale(this.currentWeapon() === 'longwind' ? 1.4 : 1.15).setDepth(3.1 + this.py / 10000);
    this.percRing.setPosition(this.px, this.py);
    const pr = run.passives.perceptionRadius();
    this.percRing.setVisible(pr > 0).setScale(pr / 32);
    this.barrierRing.setPosition(this.px, this.py).setAlpha(run.passives.has('barrier') && run.barrier.layers > 0 ? 0.25 + Math.min(0.5, run.barrier.layers / 200) : 0);
    // Fire
    const inSewage = this.inPool(this.px, this.py);
    this.heat.update(dt, inSewage);
    this.fireCd -= dt;
    const wid = this.currentWeapon();
    const w = WEAPONS[wid];
    if (wantFire && this.fireCd <= 0 && (wid !== 'pump' || this.heat.canFire())) {
      this.fire(ang);
      this.fireCd = 1 / (w.rate * run.passives.fireRateMult());
      if (wid === 'pump') {
        this.heat.onShot(w.heatPerShot * run.gear.mult('heat'));
        if (!this.heat.canFire()) this.say('Jin', inSewage ? 'Barrel too hot. Dunking it in the sewage. Hiss.' : 'Barrel too hot. (Sewage cools it faster. Gross, but efficient.)', 2.5);
      }
    }
    const base = touch.enabled ? TOUCH.cameraZoom : CAMERA_ZOOM;
    this.cameras.main.setZoom(wid === 'longwind' ? base * 0.78 : base);
  }

  /** Nearest hittable enemy, bosses preferred a little (touch auto-aim). */
  nearestTarget(): Enemy | null {
    let best: Enemy | null = null; let bd = 1e9;
    for (const e of this.enemies) {
      if (!e.alive || e.invulnerable || e.kind === 'uncle') continue;
      const d = Math.hypot(e.x - this.px, e.y - this.py) * (e.def.boss ? 0.8 : 1);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  private fire(ang: number): void {
    const w = WEAPONS[this.currentWeapon()];
    const ps = run.passives;
    const range = w.range * ps.rangeMult() * run.gear.mult('range');
    const dmg = w.damage * ps.damageMult() * run.gear.mult('damage');
    for (let i = 0; i < w.pellets; i++) {
      const a = ang + (w.pellets > 1 ? (i / (w.pellets - 1) - 0.5) * w.spread : (Math.random() - 0.5) * w.spread) + (Math.random() - 0.5) * 0.04;
      const sx = this.px; const sy = this.py;
      const tint = this.currentWeapon() === 'silver' ? 0xd0e8ff : ps.has('penetration') ? 0x60f0ff : 0xffe080;
      const sprite = this.add.image(sx, sy, tex(this, 'tracer', tint)).setRotation(a).setDepth(4).setScale(w.id === 'longwind' || w.id === 'silver' ? 1.4 : 0.8, 1);
      this.bullets.push({ x: sx, y: sy, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, dmg, left: range, pierce: ps.has('penetration'), warp: ps.has('warp'), hit: new Set(), sprite, dead: false });
    }
    const mx = this.px + Math.cos(ang) * 26; const my = this.py + 2 + Math.sin(ang) * 26;
    const flash = this.add.image(mx, my, ATLAS, `fx/muzzle${Math.floor(Math.random() * 3)}`).setRotation(ang).setDepth(4).setScale(w.pellets > 1 ? 1.2 : 0.9);
    this.time.delayedCall(50, () => flash.destroy());
    this.cameras.main.shake(40, w.id === 'longwind' || w.id === 'silver' ? 0.004 : 0.0015);
    bus.emit('shot', { weapon: w.id });
  }

  private updateBullets(dt: number): void {
    const homing = PASSIVE_NUM.warpTurnRate * dt;
    for (const b of this.bullets) {
      if (b.dead) continue;
      if (b.warp) {
        // Curve toward the nearest live enemy ahead.
        let best: Enemy | null = null; let bd = PASSIVE_NUM.warpHomingRange;
        for (const e of this.enemies) {
          if (!e.alive || b.hit.has(e.id) || e.invulnerable) continue;
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bd) { bd = d; best = e; }
        }
        if (best) {
          const cur = Math.atan2(b.vy, b.vx);
          const want = Math.atan2(best.y - b.y, best.x - b.x);
          const diff = Phaser.Math.Angle.Wrap(want - cur);
          if (Math.abs(diff) < 1.6) {
            const na = cur + Phaser.Math.Clamp(diff, -homing, homing);
            const sp = Math.hypot(b.vx, b.vy);
            b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
          }
        }
      }
      const ox = b.x; const oy = b.y;
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.left -= Math.hypot(b.vx, b.vy) * dt;
      b.sprite.setPosition(b.x, b.y).setRotation(Math.atan2(b.vy, b.vx));
      if (b.left <= 0 || b.x < -50 || b.y < -50 || b.x > this.arena.w + 50 || b.y > this.arena.h + 50) { b.dead = true; continue; }
      if (!b.warp && this.inWall(b.x, b.y)) { b.dead = true; this.puff(b.x, b.y, 0x999999, 2); continue; }
      // Barrels
      for (const br of this.barrels) {
        if (br.alive && segDist(ox, oy, b.x, b.y, br.x, br.y) < 16) { this.explodeBarrel(br); if (!b.pierce) b.dead = true; }
      }
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (!e.alive || b.hit.has(e.id)) continue;
        const d = segDist(ox, oy, b.x, b.y, e.x, e.y);
        if (d > e.radius + 3) continue;
        b.hit.add(e.id);
        let vital = false;
        if (e.vitalOn) {
          const v = e.vitalPoint();
          vital = segDist(ox, oy, b.x, b.y, v.x, v.y) < BOSS.vitalRadius + 6;
        }
        this.damageEnemy(e, b.dmg, vital, false);
        if (!b.pierce) { b.dead = true; break; }
      }
    }
    for (const b of this.bullets) if (b.dead) b.sprite.destroy();
    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  damageEnemy(e: Enemy, base: number, vital: boolean, melee: boolean): void {
    if (!e.alive) return;
    if (e.invulnerable) { if (Math.random() < 0.1) this.number(e.x, e.y - e.radius, 'HIDING', '#aaaaaa'); return; }
    if (e.isClone) {
      this.puff(e.x, e.y, 0x606080, 10);
      this.number(e.x, e.y - 10, 'FAKE', '#aaaaff');
      e.destroy();
      return;
    }
    const ps = run.passives;
    const r = resolveHit({
      base, armour: e.def.armour ?? 0, penetration: ps.has('penetration'), gaze: ps.has('gaze') && !melee,
      hitsSoFar: e.hits, boss: !!e.def.boss, vital, maxHp: e.maxHp, hp: e.hp, gazePct: this.level.gazePct,
    });
    e.hits += 1;
    e.hp -= r.damage;
    e.flashT = 0.06;
    if (r.vital) {
      this.number(e.x, e.y - e.radius, `VITAL ${Math.round(r.damage)}`, '#ff40ff', 26);
      this.puff(e.x, e.y, 0xff40ff, 14);
      e.vitalOn = false; e.vitalT = BOSS.vitalOffTime;
    } else if (r.gazeKill) this.number(e.x, e.y - e.radius, 'GAZE', '#ff80ff', 18);
    else this.number(e.x, e.y - e.radius, `${Math.round(r.damage)}`, melee ? '#ffd0a0' : '#ffffff');
    bus.emit('enemyDamaged', { id: e.id, amount: r.damage, vital: r.vital, x: e.x, y: e.y });
    if (e.hp <= 0) this.killEnemy(e, isSoloClaim(r.damage, e.maxHp));
  }

  /** stolen: the killing hit qualified under the 30% rule. */
  killEnemy(e: Enemy, solo: boolean, byRival = false): void {
    if (!e.alive) return;
    e.alive = false;
    const def = e.def;
    let xp = def.xp; let credits = def.credits; let stolen = false;
    if (e.rivalFight) {
      if (byRival) { xp = 0; credits = 0; }
      else if (solo) stolen = true;
      else { xp = Math.round(xp / 4); credits = Math.round(credits / 4); }
    }
    if (!byRival) {
      bus.emit('enemyKilled', { id: e.id, kind: e.kind, level: def.level, xp, credits, boss: !!def.boss, stolen, x: e.x, y: e.y });
      if (stolen) bus.emit('steal', { kind: e.kind });
      if (this.hunt) { this.huntKills += 1; this.huntCredits += credits; }
    }
    this.puff(e.x, e.y, def.color, def.boss ? 60 : 8);
    this.decal(e);
    if (def.boss) this.boom(e.x, e.y, ENEMY_ART[e.kind].scale * 1.6);
    if (def.boss) this.cameras.main.shake(300, 0.01);
    e.destroy();
    this.onEnemyKilled?.(e);
    const k = run.score.kills;
    for (const [n, line] of KILL_LINES) {
      if (k >= n && !this.killLines.has(n) && !run.flags[`kl${n}`]) { this.killLines.add(n); run.flags[`kl${n}`] = true; this.say('Jin', line); }
    }
  }

  private updateEnemies(dt: number): void {
    const pr = run.passives.perceptionRadius();
    const list = this.enemies;
    for (const e of list) {
      if (!e.alive) continue;
      const def = e.def;
      const dx = this.px - e.x; const dy = this.py - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist; const ny = dy / dist;
      // Walk direction: straight at the player when in sight, else follow the path around walls.
      e.losT -= dt;
      if (e.losT <= 0) { e.losT = 0.15 + Math.random() * 0.1; e.los = this.lineOfSight(e.x, e.y, this.px, this.py); }
      let wx = nx; let wy = ny;
      if (!e.los) { const d = this.flowField.direction(e.x, e.y); if (d) { wx = d.x; wy = d.y; } }
      let sp = def.speed * (e.slowT > 0 ? 0.5 : 1);
      if (e.kind === 'bloodRaven' && e.hp < e.maxHp * 0.5) sp *= 1.5;
      let vx = 0; let vy = 0;
      e.cd -= dt;
      switch (def.behaviour) {
        case 'chase':
          vx = wx * sp; vy = wy * sp;
          break;
        case 'ranged': {
          const want = 6 * M;
          const los = e.los;
          if (!los || dist > want + 60) { vx = wx * sp; vy = wy * sp; }
          else if (dist < want - 80) { vx = -nx * sp; vy = -ny * sp; }
          else { vx = -ny * sp * 0.6 * e.strafe; vy = nx * sp * 0.6 * e.strafe; }
          if (e.cd <= 0 && dist < 14 * M && los) {
            e.cd = 1 / (def.fireRate ?? 1);
            this.enemyShoot(e, nx, ny);
          }
          break;
        }
        case 'charger': {
          if (e.kind === 'bloodRaven' && e.state !== 'flee' && e.hp < e.maxHp * 0.1) {
            e.state = 'flee'; e.stateT = 2.2;
            this.say('Blood Raven', 'BLOOD ESCAPE! (burns ten years of lifespan) You haven\'t seen the last of--', 3);
            e.sprite.setScale(0.25);
            e.invulnerable = true;
          }
          if (e.state === 'flee') {
            e.stateT -= dt;
            vx = -nx * sp * 2.5; vy = -ny * sp * 2.5;
            e.sprite.setAlpha(Math.max(0, e.stateT / 2.2));
            if (e.stateT <= 0) { e.alive = false; e.destroy(); this.say('Jin', '(I let the little bird go. Someone has to deliver the bad news.)'); }
            break;
          }
          if (e.rivalFight && dist > 7 * M) {
            vx = Math.cos(this.t * 1.7 + e.id) * sp * 0.3; vy = Math.sin(this.t * 1.3 + e.id) * sp * 0.3;
            break;
          }
          if (e.kind === 'warden') {
            e.blinkT -= dt;
            if (e.blinkT <= 0 && e.state === 'move') {
              e.blinkT = 5;
              this.puff(e.x, e.y, 0x6020a0, 20);
              e.x = this.px - nx * 4 * M + (Math.random() - 0.5) * 60; e.y = this.py - ny * 4 * M;
              [e.x, e.y] = this.clampArena(e.x, e.y, e.radius);
              this.puff(e.x, e.y, 0x6020a0, 20);
              e.state = 'windup'; e.stateT = BOSS.chargeWindup * 0.7;
              const ddx = this.px - e.x; const ddy = this.py - e.y; const dl = Math.hypot(ddx, ddy) || 1;
              e.dirX = ddx / dl; e.dirY = ddy / dl;
            }
          }
          if (e.state === 'move') {
            vx = wx * sp; vy = wy * sp;
            if (dist < 8 * M && e.cd <= 0) { e.state = 'windup'; e.stateT = BOSS.chargeWindup; e.dirX = nx; e.dirY = ny; }
          } else if (e.state === 'windup') {
            e.stateT -= dt;
            e.warnT = 0.1;
            if (e.stateT <= 0) { e.state = 'charge'; e.stateT = BOSS.chargeTime; }
          } else if (e.state === 'charge') {
            e.stateT -= dt;
            vx = e.dirX * sp * BOSS.chargeSpeedMult; vy = e.dirY * sp * BOSS.chargeSpeedMult;
            if (e.stateT <= 0) { e.state = 'move'; e.cd = BOSS.chargeCooldown * (0.7 + Math.random() * 0.6); }
          }
          break;
        }
        case 'summoner':
          vx = wx * sp; vy = wy * sp;
          e.summonT -= dt;
          if (e.summonT <= 0 && (!def.summons || e.summoned < GRIND.summonMax)) {
            e.summonT = BOSS.summonEvery;
            for (let i = 0; i < (def.summonCount ?? BOSS.summonCount); i++) {
              e.summoned += 1;
              const a = Math.random() * Math.PI * 2;
              this.spawn(def.summons ?? 'spiderling', e.x + Math.cos(a) * 70, e.y + Math.sin(a) * 70);
            }
          }
          if (e.cd <= 0 && dist < 16 * M) { e.cd = 1.4; this.enemyShoot(e, nx, ny, 3); }
          break;
        case 'stealth': {
          // Circle the player, dash in every few seconds.
          if (e.state === 'charge') {
            e.stateT -= dt;
            vx = e.dirX * sp * STEALTH.dashSpeedMult; vy = e.dirY * sp * STEALTH.dashSpeedMult;
            if (e.stateT <= 0) { e.state = 'move'; e.cd = STEALTH.dashEvery * (0.6 + Math.random() * 0.8); }
          } else {
            const want = 5 * M;
            const radial = dist > want ? 1 : -0.6;
            if (!e.los) { vx = wx * sp * 0.8; vy = wy * sp * 0.8; }
            else { vx = (nx * radial - ny * e.strafe * 0.9) * sp * 0.7; vy = (ny * radial + nx * e.strafe * 0.9) * sp * 0.7; }
            if (e.cd <= 0 && !e.isClone) { e.state = 'charge'; e.stateT = 0.45; e.dirX = nx; e.dirY = ny; }
            if (e.isClone && e.cd <= 0) { e.state = 'charge'; e.stateT = 0.45; e.dirX = nx; e.dirY = ny; }
          }
          const seen = pr > 0 && dist <= pr;
          e.revealed = seen;
          const a = seen ? STEALTH.revealAlpha : e.state === 'charge' ? 0.35 : STEALTH.hiddenAlpha;
          e.sprite.setAlpha(a);
          e.label?.setAlpha(seen ? 1 : 0);
          // Perception hears the real heartbeat: clones get no marker.
          e.mark?.setVisible(seen && !e.isClone).setPosition(e.x, e.y).setAlpha(0.5 + 0.5 * Math.sin(this.t * 10));
          break;
        }
        case 'hopper':
          e.hopT -= dt;
          if (e.hopT <= 0) {
            e.hopT = 1.4;
            this.puff(e.x, e.y, 0xc0c0ff, 4);
            const a = Math.random() * Math.PI * 2; const r = 150 + Math.random() * 350;
            [e.x, e.y] = this.clampArena(this.px + Math.cos(a) * r, this.py + Math.sin(a) * r, 30);
          }
          break;
        case 'coward': {
          const guards = list.filter((g) => g.alive && g.kind === 'bodyguard');
          let tx: number; let ty: number;
          if (guards.length) {
            const gx = guards.reduce((s, g) => s + g.x, 0) / guards.length;
            const gy = guards.reduce((s, g) => s + g.y, 0) / guards.length;
            const gdx = gx - this.px; const gdy = gy - this.py; const gl = Math.hypot(gdx, gdy) || 1;
            tx = gx + (gdx / gl) * 60; ty = gy + (gdy / gl) * 60;
          } else { tx = e.x - nx * 200; ty = e.y - ny * 200; }
          const ddx = tx - e.x; const ddy = ty - e.y; const dl = Math.hypot(ddx, ddy);
          if (dl > 8) { vx = (ddx / dl) * sp; vy = (ddy / dl) * sp; }
          break;
        }
        default: break;
      }
      // Boss vital spot (visible with Weakness Gaze)
      if (def.boss && e.vitalSprite && !def.noVital) {
        e.vitalT -= dt;
        if (e.vitalT <= 0) {
          e.vitalOn = !e.vitalOn;
          e.vitalT = e.vitalOn ? BOSS.vitalOnTime : BOSS.vitalOffTime;
          if (e.vitalOn) e.vitalAngle = Math.random() * Math.PI * 2;
        }
        const show = e.vitalOn && run.passives.has('gaze') && !e.invulnerable;
        if (!run.passives.has('gaze')) e.vitalOn = false;
        const v = e.vitalPoint();
        e.vitalSprite.setVisible(show).setPosition(v.x, v.y).setScale((BOSS.vitalRadius / 32) * (1 + 0.3 * Math.sin(this.t * 14)));
      }
      if (e.slowT > 0) e.slowT -= dt;
      e.x += vx * dt; e.y += vy * dt;
      if (def.behaviour !== 'hopper') {
        const pdx = e.x - this.px; const pdy = e.y - this.py; const pd = Math.hypot(pdx, pdy) || 0.01; const rr = e.radius + PLAYER.radius;
        if (pd < rr && e.state !== 'charge') { e.x = this.px + (pdx / pd) * rr; e.y = this.py + (pdy / pd) * rr; }
        [e.x, e.y] = this.collide(e.x, e.y, e.radius);
      }
      // Contact damage
      if (def.damage > 0 && !e.invulnerable && dist < e.radius + PLAYER.radius + 4 && this.invuln <= 0) {
        this.hurtPlayer(def.damage * e.dmgScale, e);
      }
      // Mastery melee is handled in updateMelee.
      this.placeSprite(e, vx, dt);
    }
    // Separation (cheap)
    const live = list.filter((e) => e.alive && e.def.behaviour !== 'hopper');
    for (let i = 0; i < live.length; i++) {
      const a = live[i];
      for (let j = i + 1; j < live.length; j++) {
        const b = live[j];
        const dx = b.x - a.x; const dy = b.y - a.y; const rr = a.radius + b.radius;
        if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < rr) {
          const push = (rr - d) * 0.5; const ux = dx / d; const uy = dy / d;
          const wa = a.def.boss ? 0.1 : 1; const wb = b.def.boss ? 0.1 : 1;
          a.x -= ux * push * wa; a.y -= uy * push * wa; b.x += ux * push * wb; b.y += uy * push * wb;
        }
      }
    }
    // Bodies never sit on the player: push out after separation, then keep them out of walls.
    for (const e of live) {
      if (e.state === 'charge' || e.invulnerable) continue;
      const pdx = e.x - this.px; const pdy = e.y - this.py; const pd = Math.hypot(pdx, pdy) || 0.01; const rr = e.radius + PLAYER.radius;
      if (pd < rr) { e.x = this.px + (pdx / pd) * rr; e.y = this.py + (pdy / pd) * rr; }
      [e.x, e.y] = this.collide(e.x, e.y, e.radius);
      e.sprite.x = e.x; e.shadow?.setPosition(e.x, e.y + e.radius * 0.55);
    }
    this.enemies = this.enemies.filter((e) => e.alive);
  }

  /** Sprite follows the body: faces the player, bobs while walking, flashes when hit or winding up. */
  private placeSprite(e: Enemy, vx: number, dt: number): void {
    const art = ENEMY_ART[e.kind];
    e.walkT += dt * (Math.abs(vx) > 1 ? 1 : 0);
    const bob = Math.abs(Math.sin(e.walkT * 12)) * 2 * art.scale;
    e.sprite.setPosition(e.x, e.y - bob);
    e.sprite.setFlipX(this.px < e.x);
    e.sprite.setDepth(2 + e.y / 10000);
    e.shadow?.setPosition(e.x, e.y + e.radius * 0.55);
    e.label?.setPosition(e.x, e.y - art.scale * 20 - 10);
    if (e.state === 'flee') { e.sprite.setScale(art.scale * 0.45); return; }
    if (e.flashT > 0) { e.flashT -= dt; e.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); e.sprite.setScale(art.scale * 1.08); }
    else if (e.warnT > 0) { e.warnT -= dt; const on = Math.floor(this.t * 20) % 2 === 0; e.sprite.setTint(on ? 0xff3030 : 0xffffff).setTintMode(on ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY); e.sprite.setScale(art.scale * (on ? 1.12 : 1)); }
    else { e.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY); e.sprite.setScale(art.scale); }
  }

  lineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 24);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.inWall(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false;
    }
    return true;
  }

  private enemyShoot(e: Enemy, nx: number, ny: number, n = 1): void {
    const def = e.def;
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(ny, nx) + (n > 1 ? (i - (n - 1) / 2) * 0.25 : 0);
      const r = def.projRadius ?? 6;
      const color = e.kind === 'elite' ? 0xa0e0ff : def.slows ? 0xeeeeee : e.kind === 'queen' ? 0x80ff40 : 0xffa040;
      const pf = PROJECTILE_ART[e.kind];
      const sprite = pf ? this.add.image(e.x, e.y, ATLAS, pf).setScale(Math.max(1, r / 8)).setRotation(a).setDepth(3) : this.add.image(e.x, e.y, tex(this, 'circle', color)).setScale(r / 32).setDepth(3);
      const sp = def.projSpeed ?? 300;
      this.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r, dmg: def.damage * e.dmgScale, slows: !!def.slows, sprite, life: 4 });
    }
  }

  private updateShots(dt: number): void {
    for (const s of this.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      s.sprite.setPosition(s.x, s.y);
      if (this.inWall(s.x, s.y)) s.life = 0;
      if (s.life > 0 && Math.hypot(s.x - this.px, s.y - this.py) < s.r + PLAYER.radius && this.invuln <= 0) {
        const blocked = this.hurtPlayer(s.dmg, null);
        if (s.slows && !blocked) this.slowT = SLOW.time;
        s.life = 0;
      }
    }
    for (const s of this.shots) if (s.life <= 0) s.sprite.destroy();
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  hurtPlayer(amount: number, src: Enemy | null): boolean {
    if (this.invuln > 0) return true;
    const blocked = run.hurt(amount, this.level.layers);
    this.invuln = blocked ? 0.15 : PLAYER.hitInvuln;
    if (blocked) {
      this.puff(this.px, this.py, 0x40e0ff, 6);
      if (src?.kind === 'bloodRaven' && !run.flags.ravenRipple) {
        run.flags.ravenRipple = true;
        this.say('Blood Raven', 'My full-power strike... only RIPPLED it?!');
      }
    } else {
      this.cameras.main.shake(120, 0.006);
      if (src?.def.poisons) this.poisonT = POISON.time;
    }
    return blocked;
  }

  private updateNpcs(dt: number): void {
    for (const n of this.npcs) {
      if (n.orbit) {
        if (n.orbit.alive) {
          n.angle += dt * 0.6;
          n.tx = n.orbit.x + Math.cos(n.angle) * (n.orbit.radius + 90);
          n.ty = n.orbit.y + Math.sin(n.angle) * (n.orbit.radius + 90);
          if (Math.random() < dt * 4) {
            this.fx.lineStyle(2, 0xffe060, 0.8).lineBetween(n.x, n.y, n.orbit.x, n.orbit.y);
          }
        } else n.orbit = undefined;
      }
      if (n.tx !== undefined && n.ty !== undefined) {
        const dx = n.tx - n.x; const dy = n.ty - n.y; const d = Math.hypot(dx, dy);
        if (d > 4) { n.x += (dx / d) * n.speed * dt; n.y += (dy / d) * n.speed * dt; }
      }
      n.sprite.setPosition(n.x, n.y);
      n.label.setPosition(n.x, n.y - 30);
    }
  }

  private updateMelee(dt: number): void {
    this.meleeCd.update(dt);
    if (!run.passives.has('mastery') || !this.meleeCd.ready()) return;
    let best: Enemy | null = null; let bd = PASSIVE_NUM.meleeRange;
    for (const e of this.enemies) {
      if (!e.alive || e.invulnerable) continue;
      const d = Math.hypot(e.x - this.px, e.y - this.py) - e.radius;
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) return;
    this.meleeCd.trigger();
    const a = Math.atan2(best.y - this.py, best.x - this.px);
    this.fx.lineStyle(4, 0xffd0a0, 0.9).beginPath().arc(this.px, this.py, 34, a - 0.8, a + 0.8).strokePath();
    this.damageEnemy(best, PASSIVE_NUM.meleeDamage * run.passives.meleeMult() * run.passives.damageMult(), false, true);
  }

  private updateHazards(dt: number): void {
    if (this.poisonT > 0) { this.poisonT -= dt; run.hurtDirect(POISON.dps * dt); }
    if (this.storm) {
      this.stormT += dt;
      this.stormRateT -= dt;
      if (this.stormRateT <= 0) { this.stormRateT = 1; this.stormRate = STORM.drainMin + Math.random() * (STORM.drainMax - STORM.drainMin); }
      const before = run.barrier.layers;
      run.barrier.drain(this.stormRate, dt);
      if (before !== run.barrier.layers) bus.emit('barrierChanged', { layers: run.barrier.layers });
      if (run.barrier.layers <= 0) run.hurtDirect(STORM.hpDrainPerSec * dt);
      // Bone shards
      for (let i = 0; i < 3; i++) {
        const cam = this.cameras.main;
        const x = cam.worldView.x + Math.random() * cam.worldView.width;
        const y = cam.worldView.y - 10;
        this.particle(x, y, 0xe8dcc0, -200 + Math.random() * 100, 500 + Math.random() * 300, 1.4);
      }
    }
  }

  private updateFx(dt: number): void {
    this.fx.clear();
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96;
      p.img.setPosition(p.x, p.y).setAlpha(Math.max(0, p.life / p.max));
      if (p.life <= 0) p.img.destroy();
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const n of this.nums) {
      n.life -= dt;
      n.t.y -= 40 * dt;
      n.t.setAlpha(Math.max(0, n.life / 0.8));
    }
  }

  // ---------- Effects ----------

  puff(x: number, y: number, color: number, n: number): void {
    const cap = Math.min(n, 300 - this.particles.length);
    for (let i = 0; i < cap; i++) {
      const a = Math.random() * Math.PI * 2; const s = 60 + Math.random() * 240;
      this.particle(x, y, color, Math.cos(a) * s, Math.sin(a) * s, 0.4 + Math.random() * 0.4);
    }
  }

  private particle(x: number, y: number, color: number, vx: number, vy: number, life: number): void {
    if (this.particles.length > 400) return;
    const img = this.add.image(x, y, tex(this, 'px', color)).setScale(0.6).setDepth(4);
    this.particles.push({ x, y, vx, vy, life, max: life, img });
  }

  number(x: number, y: number, s: string, color: string, size = 16): void {
    if (this.nums.length < 40) {
      const t = text(this, x, y, s, size, color, { fontStyle: 'bold', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(7);
      this.nums.push({ t, life: 0.8 });
      return;
    }
    const n = this.nums[this.numIdx++ % this.nums.length];
    n.t.setText(s).setColor(color).setFontSize(size).setPosition(x + (Math.random() - 0.5) * 20, y).setAlpha(1);
    n.life = 0.8;
  }

  private decals: Phaser.GameObjects.Image[] = [];

  /** Leave a splat on the floor (green for goblins and bugs, none for bones and dummies). */
  private decal(e: Enemy): void {
    if (e.isClone || e.kind === 'target' || e.kind === 'boneBeast' || e.kind === 'guardian') return;
    const green = ['goblin', 'goblinWarrior', 'goblinCommander', 'worker', 'spinner', 'poison', 'general', 'queen', 'spiderling'].includes(e.kind);
    const d = this.add.image(e.x, e.y + 4, ATLAS, green ? 'fx/blood_green0' : (Math.random() < 0.5 ? 'fx/blood_red0' : 'fx/blood_red1'))
      .setDepth(0.5).setAlpha(0.85).setScale(ENEMY_ART[e.kind].scale).setRotation(Math.random() * 6.28);
    this.decals.push(d);
    if (this.decals.length > 90) this.decals.shift()?.destroy();
  }

  /** Three-frame explosion. */
  boom(x: number, y: number, scale: number): void {
    const img = this.add.image(x, y, ATLAS, 'fx/explosion0').setScale(scale).setDepth(6);
    this.time.delayedCall(90, () => img.setFrame('fx/explosion1'));
    this.time.delayedCall(180, () => img.setFrame('fx/explosion2'));
    this.time.delayedCall(300, () => img.destroy());
  }

  private explodeBarrel(b: Barrel): void {
    this.boom(b.x, b.y, 3.5);
    bus.emit('explosion', { big: false });
    b.alive = false;
    b.img.destroy();
    this.puff(b.x, b.y, 0xff8020, 40);
    this.cameras.main.shake(200, 0.008);
    this.fx.fillStyle(0xff8020, 0.5).fillCircle(b.x, b.y, 3.5 * M);
    for (const e of this.enemies) {
      if (e.alive && Math.hypot(e.x - b.x, e.y - b.y) < 3.5 * M + e.radius) this.damageEnemy(e, 300, false, true);
    }
  }

  // ---------- Geometry ----------

  edgePoint(): [number, number] {
    const a = this.arena;
    for (let tries = 0; tries < 30; tries++) {
      const side = Math.floor(Math.random() * 4);
      const x = side === 0 ? 40 : side === 1 ? a.w - 40 : 40 + Math.random() * (a.w - 80);
      const y = side === 2 ? 40 : side === 3 ? a.h - 40 : 40 + Math.random() * (a.h - 80);
      if (Math.hypot(x - this.px, y - this.py) > 520 && !this.inWall(x, y)) return [x, y];
    }
    return [a.w - 60, a.h / 2];
  }

  /** A point at distance r around (cx, cy), inside the arena and not in a wall. */
  ringPoint(cx: number, cy: number, r: number): [number, number] {
    for (let tries = 0; tries < 20; tries++) {
      const a = Math.random() * Math.PI * 2;
      const [x, y] = this.clampArena(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 30);
      if (!this.inWall(x, y)) return [x, y];
    }
    return this.clampArena(cx + r, cy, 30);
  }

  clampArena(x: number, y: number, r: number): [number, number] {
    return [Phaser.Math.Clamp(x, r, this.arena.w - r), Phaser.Math.Clamp(y, r, this.arena.h - r)];
  }

  inWall(x: number, y: number): boolean {
    return this.arena.walls.some((w) => x > w[0] && x < w[0] + w[2] && y > w[1] && y < w[1] + w[3]);
  }

  private inPool(x: number, y: number): boolean {
    return this.arena.pools.some((w) => x > w[0] && x < w[0] + w[2] && y > w[1] && y < w[1] + w[3]);
  }

  private collide(x: number, y: number, r: number): [number, number] {
    [x, y] = this.clampArena(x, y, r);
    for (const w of this.arena.walls) [x, y] = pushOut(x, y, r, w);
    return [x, y];
  }

  // ---------- End states ----------

  private die(): void {
    if (run.gear.use('charm')) {
      run.flags.usedCharm = true;
      if (this.act >= 7 && this.act < 10 && !this.hunt) run.flags.charmB2 = true;
      if (this.act >= 10 && !this.hunt) run.flags.charmB3 = true;
      run.hp = run.maxHp;
      this.invuln = 2.5;
      this.cameras.main.flash(500, 255, 120, 120);
      this.say('Jin', '(The Revive Charm crumbles. Death: postponed. Receipt: kept.)', 3.5);
      return;
    }
    if (this.hunt) {
      this.dead = true;
      this.checks = [];
      run.hp = run.maxHp;
      text(this, W / 2, H / 2, 'Dragged back to the mall', 40, '#ff8080', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setScrollFactor(0).setDepth(21);
      this.time.delayedCall(1800, () => this.scene.start('Shop'));
      return;
    }
    this.dead = true;
    this.checks = [];
    this.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x000000, 0.6).setScrollFactor(0).setDepth(20);
    text(this, W / 2, H / 2 - 30, 'YOU DIED', 64, '#ff4040', { fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(21);
    text(this, W / 2, H / 2 + 40, '(F-rank, officially.) Restarting the act...', 22, '#cccccc').setOrigin(0.5).setScrollFactor(0).setDepth(21);
    this.time.delayedCall(2200, () => {
      const charmB2 = !!run.flags.charmB2; const charmB3 = !!run.flags.charmB3;
      run.restoreCheckpoint();
      run.flags.died = true;
      if (this.act >= 7 && this.act < 10) run.flags.diedB2 = true;
      if (this.act >= 10) run.flags.diedB3 = true;
      if (charmB2) run.flags.charmB2 = true;
      if (charmB3) run.flags.charmB3 = true;
      run.checkpoint();
      flow.save(); // so quitting and resuming keeps the death on record
      this.scene.restart({ act: this.act });
    });
  }

  /** Pause menu: resume, fullscreen, save and quit. Not over a cutscene, the wheel or a choice. */
  openPause(): void {
    if (this.dead || this.finished || this.cine || this.scene.isPaused() || ['Wheel', 'Choice', 'Cine', 'Pause'].some((k) => this.scene.isActive(k))) return;
    this.scene.pause();
    this.scene.pause('Hud');
    touch.move = null; touch.aim = null;
    bus.emit('line', null);
    bus.emit('ui', { kind: 'pause' });
    this.scene.launch('Pause', {
      hunt: this.hunt,
      onResume: () => { touch.move = null; touch.aim = null; this.scene.resume('Hud'); this.scene.resume(); },
      onQuit: () => {
        if (this.hunt) flow.save(); // the mall step, with everything this trip earned
        this.finished = true;
        this.scene.stop('Hud');
        this.scene.start('Title');
      },
    } satisfies PauseData);
    this.scene.bringToTop('Pause');
  }

  /** Leave the Hunting Grounds: back to the mall, keeping everything earned. */
  leaveHunt(): void {
    if (!this.hunt || this.dead || this.finished || this.cine || this.scene.isActive('Wheel')) return;
    this.finished = true;
    this.checks = [];
    run.hp = run.maxHp;
    this.cameras.main.fadeOut(400);
    this.time.delayedCall(420, () => this.scene.start('Shop'));
  }

  private complete(): void {
    if (this.dead || this.finished) return;
    this.finished = true;
    bus.emit('bossBar', null);
    bus.emit('actComplete', { act: this.act });
    run.hp = run.maxHp;
    this.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x000000, 0.5).setScrollFactor(0).setDepth(20);
    text(this, W / 2, H / 2, `ACT ${this.act} CLEAR`, 64, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(21);
    this.time.delayedCall(1800, () => flow.next(this));
  }

  /** Play-test hooks. */
  debugState() {
    return {
      portraitPaused: portraitPhone(),
      act: this.act, t: this.t, px: this.px, py: this.py, enemies: this.enemies.filter((e) => e.alive).map((e) => ({ kind: e.kind, hp: Math.round(e.hp), x: Math.round(e.x), y: Math.round(e.y), vital: e.vitalOn })),
      hp: run.hp, level: run.progression.level, layers: run.barrier.layers, passives: run.passives.count, weapon: this.currentWeapon(), dead: this.dead, finished: this.finished, storm: this.storm,
      passiveNames: PASSIVES.slice(0, run.passives.count).map((p) => p.name),
    };
  }

  debugKillAll(): void {
    for (const e of [...this.enemies]) if (e.alive && e.kind !== 'uncle') this.killEnemy(e, true);
  }

  debugSetAim(x: number, y: number): void { this.aimX = x; this.aimY = y; }
}

const KILL_LINES: [number, string][] = [
  [10, 'It\'s not bravery. It\'s maths.'],
  [60, 'Like mowing a lawn. Except the grass screams and has teeth.'],
  [200, 'I\'ve stopped counting. The system hasn\'t.'],
  [500, 'Five hundred. My trigger finger has its own level now.'],
  [900, 'Somewhere, an accountant is crying over my ammo bill. It\'s zero.'],
];

function segDist(x1: number, y1: number, x2: number, y2: number, px: number, py: number): number {
  const dx = x2 - x1; const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}

function pushOut(x: number, y: number, r: number, w: Rect): [number, number] {
  const cx = Phaser.Math.Clamp(x, w[0], w[0] + w[2]);
  const cy = Phaser.Math.Clamp(y, w[1], w[1] + w[3]);
  const dx = x - cx; const dy = y - cy;
  const d = Math.hypot(dx, dy);
  if (d >= r) return [x, y];
  if (d === 0) {
    // Centre inside the rect: push out the nearest side.
    const l = x - w[0]; const rr = w[0] + w[2] - x; const t = y - w[1]; const b = w[1] + w[3] - y;
    const m = Math.min(l, rr, t, b);
    if (m === l) return [w[0] - r, y];
    if (m === rr) return [w[0] + w[2] + r, y];
    if (m === t) return [x, w[1] - r];
    return [x, w[1] + w[3] + r];
  }
  return [cx + (dx / d) * r, cy + (dy / d) * r];
}

