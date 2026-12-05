import { describe, expect, it } from 'vitest';
import { Progression } from '../src/systems/Progression';
import { Passives } from '../src/systems/Passives';
import { Barrier } from '../src/systems/Barrier';
import { resolveHit, isSoloClaim } from '../src/systems/Combat';
import { Heat } from '../src/systems/Heat';
import { Score } from '../src/systems/Score';
import { EventBus, type GameEvents } from '../src/core/events';
import { RunState } from '../src/core/RunState';
import { XP_TABLE, PASSIVE_NUM } from '../src/config/balance';

describe('Progression', () => {
  it('levels through several thresholds at once', () => {
    const p = new Progression();
    expect(p.addXp(XP_TABLE[4])).toEqual([2, 3, 4]);
    expect(p.level).toBe(4);
  });
  it('stops at the cap', () => {
    const p = new Progression();
    p.addXp(1e9);
    expect(p.level).toBe(12);
    expect(p.progress()).toBe(1);
  });
});

describe('Passives', () => {
  it('only counts kills after unlock and scales damage 1% per kill', () => {
    const p = new Passives();
    p.unlockNext(); p.unlockNext();
    p.onKill();
    p.unlockNext();
    p.onKill(); p.onKill();
    expect(p.kills.extension).toBe(3);
    expect(p.damageMult()).toBeCloseTo(1.02);
  });
  it('sealed turns everything off', () => {
    const p = new Passives();
    for (let i = 0; i < 12; i++) p.unlockNext();
    p.sealed = true;
    expect(p.has('infinite')).toBe(false);
    expect(p.damageMult()).toBe(1);
  });
  it('caps fire rate', () => {
    const p = new Passives();
    for (let i = 0; i < 12; i++) p.unlockNext();
    p.kills.agility = 100000;
    expect(p.fireRateMult()).toBe(PASSIVE_NUM.fireRateCapMult);
  });
});

describe('Barrier', () => {
  it('absorbs one hit per layer', () => {
    const b = new Barrier();
    b.add(2);
    expect(b.absorb()).toBe(true);
    expect(b.absorb()).toBe(true);
    expect(b.absorb()).toBe(false);
    expect(b.peak).toBe(2);
  });
  it('drains fractionally over time', () => {
    const b = new Barrier();
    b.add(10);
    let removed = 0;
    for (let i = 0; i < 10; i++) removed += b.drain(3, 0.1);
    expect(removed).toBe(3);
    expect(b.layers).toBe(7);
  });
});

describe('Combat', () => {
  const base = { base: 50, armour: 20, penetration: false, gaze: false, hitsSoFar: 0, boss: false, vital: false, maxHp: 1000, hp: 1000 };
  it('armour reduces unless penetration', () => {
    expect(resolveHit(base).damage).toBe(30);
    expect(resolveHit({ ...base, penetration: true }).damage).toBe(50);
  });
  it('gaze kills on every third hit of a normal enemy', () => {
    expect(resolveHit({ ...base, gaze: true, hitsSoFar: 1 }).gazeKill).toBe(false);
    const r = resolveHit({ ...base, gaze: true, hitsSoFar: 2, hp: 700 });
    expect(r.gazeKill).toBe(true);
    expect(r.damage).toBe(700);
  });
  it('vital boss hit deals 35% and claims the kill under the 30% rule', () => {
    const r = resolveHit({ ...base, gaze: true, boss: true, vital: true, maxHp: 6000 });
    expect(r.damage).toBe(2100);
    expect(isSoloClaim(r.damage, 6000)).toBe(true);
    expect(isSoloClaim(1799, 6000)).toBe(false);
  });
});

describe('Heat', () => {
  it('locks out at full heat and cools faster in sewage', () => {
    const h = new Heat();
    for (let i = 0; i < 12; i++) h.onShot(1 / 12);
    expect(h.canFire()).toBe(false);
    h.update(0.5, true);
    expect(h.canFire()).toBe(true);
  });
});

describe('Score', () => {
  it('adds steal and boss bonuses', () => {
    const s = new Score();
    s.onKill(6, true, true);
    expect(s.points).toBe(60 + 5000 + 10000);
    expect(s.steals).toBe(1);
  });
});

describe('RunState through the bus', () => {
  it('kills give xp, unlock passives, heal and stack barrier', () => {
    const bus = new EventBus<GameEvents>();
    const r = new RunState(bus);
    r.wire();
    const ups: number[] = [];
    bus.on('levelUp', (e) => ups.push(e.level));
    for (let i = 0; i < 12; i++) r.passives.unlockNext();
    r.hp = 10;
    bus.emit('enemyKilled', { id: 1, kind: 'goblin', level: 1, xp: XP_TABLE[3], credits: 200, boss: false, stolen: false, x: 0, y: 0 });
    expect(ups).toEqual([2, 3]);
    expect(r.maxHp).toBe(112);
    expect(r.hp).toBe(112);
    expect(r.barrier.layers).toBe(1);
    expect(r.hurt(50)).toBe(true);
    expect(r.hp).toBe(112);
  });
  it('checkpoint restores the act start', () => {
    const r = new RunState(new EventBus<GameEvents>());
    r.credits = 5; r.checkpoint();
    r.credits = 999; r.restoreCheckpoint();
    expect(r.credits).toBe(5);
  });
});

describe('ensureLevel', () => {
  it('grants missing levels and one passive per level', () => {
    const r = new RunState(new EventBus<GameEvents>());
    r.grantPassive();
    r.ensureLevel(6);
    expect(r.progression.level).toBe(6);
    expect(r.passives.count).toBe(6);
    expect(r.pendingWheel.length).toBe(6);
    r.ensureLevel(3);
    expect(r.progression.level).toBe(6);
  });
});
