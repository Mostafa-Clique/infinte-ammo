// The expected player after N acts and the full Hunting Grounds allowance, and how hard Book Two acts get.
// Plain TypeScript, no Phaser. "Proportional" here means:
//   life (enemy HP)        x expected Damage Amplification   (1 + kills%)
//   toughness (enemy hits)  x expected max HP / starting HP   (Life Amplification: +2 max HP a kill),
//                           using the geometric mean of the grinder's and the no-grind player's max HP so the hard way stays survivable
//   density (enemy counts)  x sqrt(power growth since the reference act)
//   barrier (layers a hit)  x expected kills / killsPerLayerCost (Kinetic Barrier: +1 layer a kill)
import { GRIND, HUNT, PASSIVE_NUM, PLAYER } from '../config/balance';

/** Waves the Hunting Grounds hold after `act` (0 if no mall follows it). */
export function huntWaves(act: number): number {
  return GRIND.shopAfter.includes(act) ? GRIND.wavesPerAct * act : 0;
}

/** Enemies in one Hunting Grounds wave (base stream plus elites). */
export function waveSize(wave: number): number {
  const base = Math.min(HUNT.waveCap, HUNT.baseWave + HUNT.wavePlus * (wave - 1));
  const elite = wave % HUNT.eliteEvery === 0 ? Math.ceil(wave / HUNT.eliteEvery) * 2 : 0;
  return base + elite;
}

/** Kills from clearing waves 1..n. */
export function huntKills(waves: number): number {
  let k = 0;
  for (let w = 1; w <= waves; w++) k += waveSize(w);
  return k;
}

/** Expected kills when `act` starts. grind = every allowed wave cleared at every mall before it. */
export function killsAtStart(act: number, grind = true): number {
  let k = 0;
  for (let a = 1; a < act; a++) {
    k += GRIND.storyKills[a] ?? 0;
    if (grind) k += huntKills(huntWaves(a));
  }
  return k;
}

export interface Power { kills: number; damageMult: number; maxHp: number }

export function power(act: number, grind = true): Power {
  const kills = killsAtStart(act, grind);
  return {
    kills,
    damageMult: 1 + (kills * PASSIVE_NUM.damagePctPerKill) / 100,
    maxHp: PLAYER.maxHp + kills * PASSIVE_NUM.lifeMaxHpPerKill,
  };
}

export interface ActScale { hp: number; damage: number; density: number; layers: number; gazePct?: number }

/** Multipliers for an act's enemies (1x before Book Two). */
export function actScale(act: number): ActScale {
  if (act < GRIND.scaledFrom) return { hp: 1, damage: 1, density: 1, layers: 1 };
  const p = power(act);
  const ref = power(GRIND.densityRefAct);
  return {
    hp: p.damageMult,
    damage: Math.sqrt(p.maxHp * power(act, false).maxHp) / PLAYER.maxHp,
    density: Math.sqrt(p.damageMult / ref.damageMult),
    layers: Math.max(1, Math.round(p.kills / GRIND.killsPerLayerCost)),
    gazePct: GRIND.gazePct,
  };
}

/** Scale an enemy count by an act's density, at least 1. */
export function scaledCount(n: number, s: ActScale): number {
  return Math.max(1, Math.round(n * s.density));
}
