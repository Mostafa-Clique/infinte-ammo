// The 12 Mythical passives and their per-kill counters. Plain TypeScript.
import { PASSIVE_NUM as P } from '../config/balance';

export const PASSIVES = [
  { id: 'infinite', name: 'Infinite Magazine', blurb: 'No ammo. No reload. Ever.' },
  { id: 'extension', name: 'Gun Extension', blurb: '+1% range per kill. No cap.' },
  { id: 'damage', name: 'Damage Amplification', blurb: '+1% damage per kill. No cap.' },
  { id: 'penetration', name: 'Spirit Energy Penetration', blurb: 'Shots pierce everything and ignore armour.' },
  { id: 'life', name: 'Life Amplification', blurb: 'Kills heal 100 HP and add +2 max HP.' },
  { id: 'gaze', name: 'Weakness Gaze', blurb: 'Every 3rd hit kills. Boss vital spots take 35% HP.' },
  { id: 'perception', name: 'Transcendent Perception', blurb: 'See hidden enemies. Radius grows per kill.' },
  { id: 'barrier', name: 'Kinetic Barrier', blurb: 'Each kill stores a layer that blocks one hit.' },
  { id: 'warp', name: 'Ballistic Warp', blurb: 'Bullets pass through walls and curve to targets.' },
  { id: 'mastery', name: 'Ultimate Combat Mastery', blurb: 'Auto knife slashes. Dash cuts through enemies.' },
  { id: 'strength', name: 'Strength Amplification', blurb: '+1% melee damage per kill.' },
  { id: 'agility', name: 'Agility Focus', blurb: '+0.5% speed and fire rate per kill.' },
] as const;

export type PassiveId = typeof PASSIVES[number]['id'];

export class Passives {
  /** How many passives are unlocked (0..12). Passive i is unlocked when count > i. */
  count = 0;
  /** Kills since each passive was unlocked. */
  kills: Record<PassiveId, number> = Object.fromEntries(PASSIVES.map((p) => [p.id, 0])) as Record<PassiveId, number>;
  /** When true (Trial 1) every passive is off. */
  sealed = false;
  /** Association Limiter (bonus exam): caps the Damage Amplification multiplier. null = no cap. */
  damageCap: number | null = null;

  has(id: PassiveId): boolean {
    if (this.sealed) return false;
    const i = PASSIVES.findIndex((p) => p.id === id);
    return i >= 0 && i < this.count;
  }

  /** Unlock the next passive; returns its index or -1 when all are unlocked. */
  unlockNext(): number {
    if (this.count >= PASSIVES.length) return -1;
    this.count += 1;
    return this.count - 1;
  }

  /** Count a kill toward every unlocked passive (even while sealed the counters stop). */
  onKill(): void {
    if (this.sealed) return;
    for (let i = 0; i < this.count; i++) this.kills[PASSIVES[i].id] += 1;
  }

  rangeMult(): number { return this.has('extension') ? 1 + (this.kills.extension * P.rangePctPerKill) / 100 : 1; }
  damageMult(): number {
    const m = this.has('damage') ? 1 + (this.kills.damage * P.damagePctPerKill) / 100 : 1;
    return this.damageCap === null ? m : Math.min(this.damageCap, m);
  }
  meleeMult(): number { return this.has('strength') ? 1 + (this.kills.strength * P.strengthPctPerKill) / 100 : 1; }
  fireRateMult(): number {
    return this.has('agility') ? Math.min(P.fireRateCapMult, 1 + (this.kills.agility * P.agilityPctPerKill) / 100) : 1;
  }
  speedMult(): number {
    return this.has('agility') ? Math.min(P.speedCapMult, 1 + (this.kills.agility * P.agilityPctPerKill) / 100) : 1;
  }
  perceptionRadius(): number {
    if (!this.has('perception')) return 0;
    return Math.min(P.perceptionMax, P.perceptionBase + this.kills.perception * P.perceptionPerKill);
  }

  snapshot() { return { count: this.count, kills: { ...this.kills } }; }
  restore(s: { count: number; kills: Record<PassiveId, number> }) { this.count = s.count; this.kills = { ...s.kills }; this.sealed = false; this.damageCap = null; }
}
