import { describe, expect, it } from 'vitest';
import { actScale, huntKills, huntWaves, killsAtStart, power, scaledCount, waveSize } from '../src/systems/PowerCurve';
import { GRIND } from '../src/config/balance';

describe('PowerCurve', () => {
  it('Hunting Grounds hold 3 x act waves, only where a mall follows', () => {
    expect(huntWaves(1)).toBe(3);
    expect(huntWaves(3)).toBe(9);
    expect(huntWaves(4)).toBe(0);
    expect(huntWaves(8)).toBe(24);
  });
  it('wave sizes follow HUNT (cap 40, elites every 3rd)', () => {
    expect(waveSize(1)).toBe(10);
    expect(waveSize(3)).toBe(18 + 2);
    expect(waveSize(12)).toBe(40 + 8);
    expect(huntKills(3)).toBe(10 + 14 + 20);
  });
  it('grinding adds every allowed wave of every earlier mall', () => {
    const noGrind = killsAtStart(7, false);
    const grind = killsAtStart(7, true);
    const extra = [1, 2, 3, 5, 6].reduce((k, a) => k + huntKills(3 * a), 0);
    expect(grind - noGrind).toBe(extra);
    expect(noGrind).toBe([1, 2, 3, 4, 5, 6].reduce((k, a) => k + GRIND.storyKills[a], 0));
  });
  it('acts before Book Two are not scaled', () => {
    expect(actScale(5)).toEqual({ hp: 1, damage: 1, density: 1, layers: 1 });
  });
  it('Book Two scales life with damage, hits with max HP, density from the reference act', () => {
    const s7 = actScale(7); const s9 = actScale(9); const p7 = power(7);
    expect(s7.hp).toBeCloseTo(p7.damageMult);
    expect(s7.damage).toBeCloseTo(Math.sqrt(p7.maxHp * power(7, false).maxHp) / 110);
    expect(s7.density).toBeCloseTo(1);
    expect(s9.hp).toBeGreaterThan(s7.hp);
    expect(s9.density).toBeGreaterThan(1);
    expect(s9.density).toBeLessThan(2);
    expect(scaledCount(10, s9)).toBeGreaterThan(10);
    expect(scaledCount(0.1, s7)).toBe(1);
    expect(s7.layers).toBe(Math.round(p7.kills / 60));
    expect(s7.gazePct).toBeGreaterThan(0);
    expect(s9.layers).toBeGreaterThan(s7.layers);
  });
});

import { Barrier } from '../src/systems/Barrier';
describe('Barrier layer cost', () => {
  it('a costly hit takes several layers; with too few left it breaks through', () => {
    const b = new Barrier(); b.add(10);
    expect(b.absorb(8)).toBe(true); expect(b.layers).toBe(2);
    expect(b.absorb(8)).toBe(false); expect(b.layers).toBe(0);
    expect(b.absorb(8)).toBe(false);
    b.add(1); expect(b.absorb()).toBe(true); expect(b.layers).toBe(0);
  });
});

import { resolveHit } from '../src/systems/Combat';
describe('Weakness Gaze in Book Two', () => {
  const hit = { base: 10, armour: 0, penetration: true, gaze: true, hitsSoFar: 2, boss: false, vital: false, maxHp: 1000, hp: 1000 };
  it('kills outright before Book Two', () => { expect(resolveHit(hit)).toMatchObject({ damage: 1000, gazeKill: true }); });
  it('takes a share of max HP in Book Two, killing only when that is enough', () => {
    expect(resolveHit({ ...hit, gazePct: 0.34 })).toMatchObject({ damage: 340, gazeKill: false });
    expect(resolveHit({ ...hit, gazePct: 0.34, hp: 300 })).toMatchObject({ damage: 340, gazeKill: true });
  });
});

describe('Book Three curve', () => {
  it('hunts 3N waves after Acts 9 to 11 and scales past Book Two', () => {
    expect(huntWaves(9)).toBe(27); expect(huntWaves(11)).toBe(33); expect(huntWaves(12)).toBe(0);
    expect(GRIND.shopAfter).toContain(11);
    const s9 = actScale(9), s10 = actScale(10), s12 = actScale(12);
    expect(s10.hp).toBeGreaterThan(s9.hp); expect(s12.hp).toBeGreaterThan(s10.hp);
    expect(s12.damage).toBeGreaterThan(s9.damage); expect(s12.layers).toBeGreaterThan(s9.layers);
    expect(killsAtStart(12, true)).toBeGreaterThan(killsAtStart(10, true));
  });
});
