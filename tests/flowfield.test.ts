import { describe, expect, it } from 'vitest';
import { FlowField } from '../src/systems/FlowField';

describe('FlowField', () => {
  // A wall across the middle with a gap at the bottom.
  const ff = new FlowField(320, 320, 32, [[150, 0, 20, 250]], 0);
  it('marks wall cells blocked', () => {
    expect(ff.blocked[ff.cellOf(160, 100)]).toBe(1);
    expect(ff.blocked[ff.cellOf(160, 300)]).toBe(0);
  });
  it('routes around the wall instead of into it', () => {
    ff.update(300, 50);
    const d = ff.direction(40, 50)!;
    expect(d).not.toBeNull();
    expect(d.y).toBeGreaterThan(0.5); // heads down toward the gap, not right into the wall
  });
  it('heads straight when the way is clear', () => {
    ff.update(300, 300);
    const d = ff.direction(220, 300)!;
    expect(d.x).toBeGreaterThan(0.9);
  });
  it('a following walker reaches the target without entering a wall', () => {
    ff.update(300, 50);
    let x = 40, y = 50;
    for (let i = 0; i < 400; i++) {
      const d = ff.direction(x, y); if (!d) break;
      x += d.x * 4; y += d.y * 4;
      expect(ff.blocked[ff.cellOf(x, y)]).toBe(0);
    }
    expect(Math.hypot(x - 300, y - 50)).toBeLessThan(40);
  });
});
