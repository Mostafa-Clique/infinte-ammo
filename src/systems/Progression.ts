// XP and level. Emits levelUp on the bus it is given.
import { LEVEL_CAP_RUN, XP_TABLE } from '../config/balance';

export class Progression {
  xp = 0;
  level = 1;
  cap = LEVEL_CAP_RUN;

  /** Adds XP, returns the levels gained (in order). */
  addXp(amount: number): number[] {
    this.xp += amount;
    const gained: number[] = [];
    while (this.level < this.cap && this.level + 1 < XP_TABLE.length && this.xp >= XP_TABLE[this.level + 1]) {
      this.level += 1;
      gained.push(this.level);
    }
    return gained;
  }

  /** 0..1 progress to the next level (1 when capped). */
  progress(): number {
    if (this.level >= this.cap || this.level + 1 >= XP_TABLE.length) return 1;
    const lo = XP_TABLE[this.level];
    const hi = XP_TABLE[this.level + 1];
    return Math.max(0, Math.min(1, (this.xp - lo) / (hi - lo)));
  }

  snapshot() { return { xp: this.xp, level: this.level, cap: this.cap }; }
  restore(s: { xp: number; level: number; cap: number }) { this.xp = s.xp; this.level = s.level; this.cap = s.cap; }
}
