import type Phaser from 'phaser';
import { ENEMIES, type EnemyDef, type EnemyKind } from '../config/balance';

let nextId = 1;

export class Enemy {
  id = nextId++;
  def: EnemyDef;
  hp: number;
  maxHp: number;
  hits = 0;
  vx = 0;
  vy = 0;
  alive = true;
  // AI state
  state: 'move' | 'windup' | 'charge' | 'cool' | 'flee' = 'move';
  stateT = 0;
  cd = 0;
  dirX = 0;
  dirY = 0;
  summonT = 0;
  slowT = 0;
  hopT = 0;
  blinkT = 0;
  los = true;
  losT = 0;
  strafe = Math.random() < 0.5 ? 1 : -1;
  // Boss vital spot
  vitalOn = false;
  vitalT = 0;
  vitalAngle = 0;
  // Rival squad fight (Spider General)
  rivalFight = false;
  // Shadow clones
  isClone = false;
  revealed = false;
  invulnerable = false;
  label?: Phaser.GameObjects.Text;
  shadow?: Phaser.GameObjects.Image;
  flashT = 0;
  warnT = 0;
  walkT = Math.random() * 3;
  vitalSprite?: Phaser.GameObjects.Image;
  mark?: Phaser.GameObjects.Image;

  /** Multiplies contact and projectile damage (Book Two power curve). */
  dmgScale = 1;
  /** Enemies this summoner has called in. */
  summoned = 0;

  constructor(public kind: EnemyKind, public x: number, public y: number, public sprite: Phaser.GameObjects.Image, hpScale = 1) {
    this.def = ENEMIES[kind];
    this.maxHp = Math.round(this.def.hp * hpScale);
    this.hp = this.maxHp;
    this.cd = Math.random() * 1.5;
  }

  get radius(): number { return this.def.radius; }

  vitalPoint(): { x: number; y: number } {
    return { x: this.x + Math.cos(this.vitalAngle) * this.radius * 0.75, y: this.y + Math.sin(this.vitalAngle) * this.radius * 0.75 };
  }

  destroy(): void {
    this.alive = false;
    this.sprite.destroy();
    this.label?.destroy();
    this.vitalSprite?.destroy();
    this.mark?.destroy();
    this.shadow?.destroy();
  }
}
