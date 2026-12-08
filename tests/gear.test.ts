import { describe, expect, it } from 'vitest';
import { Gear } from '../src/systems/Gear';
import { Achievements, type KeyValueStore } from '../src/systems/Achievements';
import { SHOP_ITEMS } from '../src/config/balance';

describe('Gear', () => {
  it('buys once, sums stats and respects act gates', () => {
    const g = new Gear(SHOP_ITEMS);
    expect(g.buy('hollow', 1e6, 1)).toBeNull(); // act 2+
    expect(g.buy('barrel', 25000, 1)).toBe(5000);
    expect(g.buy('barrel', 25000, 1)).toBeNull();
    expect(g.mult('range')).toBeCloseTo(1.15);
    expect(g.buy('suit', 5000, 1)).toBe(0);
    expect(g.total('maxHp')).toBe(30);
  });
  it('consumables stack to max and are used up', () => {
    const g = new Gear(SHOP_ITEMS);
    expect(g.buy('charm', 1e6, 1)).not.toBeNull();
    expect(g.canBuy('charm', 1e6, 1)).toBe(false);
    expect(g.use('charm')).toBe(true);
    expect(g.has('charm')).toBe(false);
    expect(g.use('charm')).toBe(false);
  });
});

describe('Achievements', () => {
  it('unlocks once and persists through the store', () => {
    const mem = new Map<string, string>();
    const store: KeyValueStore = { get: (k) => mem.get(k) ?? null, set: (k, v) => { mem.set(k, v); } };
    const a = new Achievements(store);
    expect(a.unlock('thief')).toBe(true);
    expect(a.unlock('thief')).toBe(false);
    expect(a.unlock('nope')).toBe(false);
    expect(new Achievements(store).has('thief')).toBe(true);
  });
  it('survives a throwing store', () => {
    const bad: KeyValueStore = { get: () => { throw new Error('blocked'); }, set: () => { throw new Error('blocked'); } };
    const a = new Achievements(bad);
    expect(a.unlock('farmer')).toBe(true);
    expect(a.has('farmer')).toBe(true);
  });
});

import { Passives } from '../src/systems/Passives';
describe('Association Limiter', () => {
  it('caps damage amplification and clears on restore', () => {
    const p = new Passives();
    for (let i = 0; i < 3; i++) p.unlockNext();
    for (let i = 0; i < 400; i++) p.onKill();
    expect(p.damageMult()).toBeGreaterThan(4);
    p.damageCap = 2;
    expect(p.damageMult()).toBe(2);
    p.restore(p.snapshot());
    expect(p.damageCap).toBeNull();
  });
});

import { SaveSlot, SAVE_VERSION } from '../src/systems/SaveGame';
describe('SaveSlot', () => {
  it('round-trips, rejects junk and clears', () => {
    const mem = new Map<string, string>();
    const slot = new SaveSlot<{ hp: number }>({ get: (k) => mem.get(k) ?? null, set: (k, v) => { mem.set(k, v); } });
    expect(slot.read()).toBeNull();
    expect(slot.write(9, 'Act 2', { hp: 50 }, 123)).toBe(true);
    expect(slot.read()).toEqual({ v: SAVE_VERSION, step: 9, label: 'Act 2', savedAt: 123, run: { hp: 50 } });
    mem.set('infinite-ammo.save', '{bad json');
    expect(slot.read()).toBeNull();
    slot.write(3, 'Act 1', { hp: 1 });
    slot.clear();
    expect(slot.read()).toBeNull();
  });
  it('migrates older saves, drops what it cannot', () => {
    const mem = new Map<string, string>();
    const store = { get: (k: string) => mem.get(k) ?? null, set: (k: string, v: string) => { mem.set(k, v); } };
    const slot = new SaveSlot<{ hp: number }>(store, 'k', (step, v) => (v === 1 ? (step >= 24 ? step + 2 : step) : null));
    mem.set('k', JSON.stringify({ v: 1, step: 25, label: 'Bonus', savedAt: 1, run: { hp: 1 } }));
    expect(slot.read()?.step).toBe(27);
    mem.set('k', JSON.stringify({ v: 1, step: 9, label: 'Act 2', savedAt: 1, run: { hp: 1 } }));
    expect(slot.read()?.step).toBe(9);
    mem.set('k', JSON.stringify({ v: SAVE_VERSION + 1, step: 9, label: 'x', savedAt: 1, run: { hp: 1 } }));
    expect(slot.read()).toBeNull();
    expect(new SaveSlot(store, 'k').read()).toBeNull();
  });
  it('works without storage', () => {
    const slot = new SaveSlot(null);
    expect(slot.write(1, 'x', {})).toBe(false);
    expect(slot.read()).toBeNull();
  });
});
