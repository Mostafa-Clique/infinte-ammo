// Damage rules: armour, penetration, Weakness Gaze, and the 30% steal rule. Plain TypeScript.
import { PASSIVE_NUM, STEAL_THRESHOLD } from '../config/balance';

export interface HitInput {
  base: number;          // weapon damage already multiplied by Damage Amplification
  armour: number;
  penetration: boolean;
  gaze: boolean;
  hitsSoFar: number;     // hits this target took from the player before this one
  boss: boolean;
  vital: boolean;        // hit a boss vital spot
  maxHp: number;
  hp: number;
  /** Book Two: a Gaze proc deals this share of max HP instead of killing outright. */
  gazePct?: number;
}

export interface HitResult { damage: number; gazeKill: boolean; vital: boolean }

export function resolveHit(h: HitInput): HitResult {
  let dmg = h.penetration ? h.base : Math.max(1, h.base - h.armour);
  let gazeKill = false;
  let vital = false;
  if (h.gaze) {
    if (h.boss) {
      if (h.vital) { dmg = Math.max(dmg, h.maxHp * PASSIVE_NUM.gazeVitalBossPct); vital = true; }
    } else if ((h.hitsSoFar + 1) % PASSIVE_NUM.gazeEveryNthHit === 0) {
      dmg = Math.max(dmg, h.gazePct ? h.maxHp * h.gazePct : h.hp);
      gazeKill = dmg >= h.hp;
    }
  }
  return { damage: dmg, gazeKill, vital };
}

/** 30% rule: a single hit of at least 30% of max HP claims all XP and loot. */
export function isSoloClaim(hitDamage: number, maxHp: number): boolean {
  return hitDamage >= maxHp * STEAL_THRESHOLD;
}
