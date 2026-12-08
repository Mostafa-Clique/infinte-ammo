// Everything that survives between scenes. Systems are wired here, through the bus.
import { LEVEL_UP_HEAL, PASSIVE_NUM, PLAYER, SHOP_ITEMS, XP_TABLE, type WeaponId } from '../config/balance';
import { Gear } from '../systems/Gear';
import { Barrier } from '../systems/Barrier';
import { Passives, PASSIVES } from '../systems/Passives';
import { Progression } from '../systems/Progression';
import { Score } from '../systems/Score';
import { bus, type EventBus, type GameEvents } from './events';

export class RunState {
  progression = new Progression();
  passives = new Passives();
  barrier = new Barrier();
  score = new Score();
  gear = new Gear(SHOP_ITEMS);
  hp = PLAYER.maxHp;
  maxHp = PLAYER.maxHp;
  credits = 325;
  creditsAtActStart = 325;
  owned: WeaponId[] = ['pump'];
  weapon: WeaponId = 'pump';
  act = 1;
  spiritGunner = false;
  flags: Record<string, boolean> = {};
  /** Passive unlocks waiting for the wheel to show them. */
  pendingWheel: number[] = [];
  private start: string | null = null;
  private unsub: (() => void)[] = [];

  constructor(private events: EventBus<GameEvents> = bus) {}

  wire(): void {
    this.unsub.forEach((u) => u());
    this.unsub = [
      this.events.on('enemyKilled', (e) => this.onKill(e)),
    ];
  }

  onKill(e: GameEvents['enemyKilled']): void {
    const p = this.passives;
    this.score.onKill(e.level, e.boss, e.stolen);
    this.credits += e.credits;
    p.onKill();
    if (p.has('life')) {
      this.maxHp += PASSIVE_NUM.lifeMaxHpPerKill;
      this.hp = Math.min(this.maxHp, this.hp + PASSIVE_NUM.lifeHealPerKill);
    }
    if (p.has('barrier')) {
      this.barrier.add(PASSIVE_NUM.barrierPerKill);
      this.events.emit('barrierChanged', { layers: this.barrier.layers });
    }
    for (const level of this.progression.addXp(e.xp)) {
      this.events.emit('levelUp', { level });
      this.grantPassive();
    }
  }

  /** Unlock the next passive and queue it for the wheel. */
  grantPassive(): void {
    if (LEVEL_UP_HEAL) this.hp = this.maxHp;
    const idx = this.passives.unlockNext();
    if (idx < 0) return;
    this.pendingWheel.push(idx);
    this.events.emit('passiveUnlocked', { index: idx, name: PASSIVES[idx].name });
  }

  /** Catch-up: make sure the player is at least this level (the system is generous). */
  ensureLevel(n: number): void {
    const need = XP_TABLE[Math.min(n, XP_TABLE.length - 1)] - this.progression.xp;
    if (need <= 0 || this.progression.level >= n) return;
    for (const level of this.progression.addXp(need)) {
      this.events.emit('levelUp', { level });
      this.grantPassive();
    }
  }

  /** Poison, storm: straight to HP, the barrier does not block it. */
  hurtDirect(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) this.events.emit('playerDied', {});
  }

  /** Damage the player; the barrier blocks first. Returns true if the hit was blocked. */
  hurt(amount: number, layerCost = 1): boolean {
    if (this.passives.has('barrier') && this.barrier.absorb(layerCost)) {
      this.events.emit('barrierChanged', { layers: this.barrier.layers });
      this.events.emit('playerDamaged', { amount: 0, blocked: true, hp: this.hp, maxHp: this.maxHp });
      return true;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.events.emit('playerDamaged', { amount, blocked: false, hp: this.hp, maxHp: this.maxHp });
    if (this.hp <= 0) this.events.emit('playerDied', {});
    return false;
  }

  /** Save the state at the start of an act so a death can restart it. */
  checkpoint(): void {
    this.creditsAtActStart = this.credits;
    this.start = JSON.stringify(this.toJSON());
  }

  restoreCheckpoint(): void {
    if (!this.start) return;
    this.fromJSON(JSON.parse(this.start));
  }

  toJSON() {
    return {
      prog: this.progression.snapshot(), passives: this.passives.snapshot(), score: this.score.snapshot(),
      layers: this.barrier.layers, peak: this.barrier.peak, hp: this.hp, maxHp: this.maxHp, credits: this.credits,
      owned: [...this.owned], weapon: this.weapon, act: this.act, spirit: this.spiritGunner, flags: { ...this.flags }, gear: this.gear.snapshot(),
    };
  }

  fromJSON(s: ReturnType<RunState['toJSON']>): void {
    this.progression.restore(s.prog);
    this.passives.restore(s.passives);
    this.score.restore(s.score);
    this.barrier.layers = s.layers; this.barrier.peak = s.peak;
    this.hp = s.maxHp; this.maxHp = s.maxHp; this.credits = s.credits;
    this.owned = [...s.owned]; this.weapon = s.weapon; this.act = s.act; this.spiritGunner = s.spirit;
    this.flags = { ...s.flags };
    this.gear.restore(s.gear);
    this.pendingWheel = [];
  }

  reset(): void {
    this.fromJSON(new RunState(this.events).toJSON());
    this.hp = PLAYER.maxHp;
    this.pendingWheel = [];
  }
}

export const run = new RunState();
