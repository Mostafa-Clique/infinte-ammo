import { describe, expect, it } from 'vitest';
import { stickVector } from '../src/core/touch';
import { TOUCH } from '../src/config/balance';

describe('stickVector', () => {
  it('is zero inside the dead zone and when released', () => {
    expect(stickVector(null).mag).toBe(0);
    expect(stickVector({ id: 1, ox: 0, oy: 0, x: TOUCH.deadZone - 1, y: 0 }).mag).toBe(0);
  });
  it('clamps to 1 past the radius and keeps direction', () => {
    const v = stickVector({ id: 1, ox: 100, oy: 100, x: 100, y: 100 - TOUCH.radius * 3 });
    expect(v.mag).toBe(1);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(-1);
  });
  it('scales between dead zone and radius', () => {
    const mid = (TOUCH.deadZone + TOUCH.radius) / 2;
    expect(stickVector({ id: 1, ox: 0, oy: 0, x: mid, y: 0 }).mag).toBeCloseTo(0.5);
  });
});
