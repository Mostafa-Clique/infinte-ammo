// Shop gear: what is owned, what it adds up to. Plain TypeScript.
import type { GearDef, GearStat } from '../config/balance';

export class Gear {
  owned: string[] = [];
  charges: Record<string, number> = {};

  constructor(private items: GearDef[]) {}

  def(id: string): GearDef | undefined { return this.items.find((i) => i.id === id); }

  has(id: string): boolean { return this.owned.includes(id) || (this.charges[id] ?? 0) > 0; }

  /** Can this be bought now (not owned / not at max, affordable, unlocked)? */
  canBuy(id: string, credits: number, act: number): boolean {
    const d = this.def(id);
    if (!d || act < d.minAct || credits < d.price) return false;
    if (d.consumable) return (this.charges[id] ?? 0) < (d.max ?? 1);
    return !this.owned.includes(id);
  }

  /** Buys and returns the credits left, or null if it cannot be bought. */
  buy(id: string, credits: number, act: number): number | null {
    if (!this.canBuy(id, credits, act)) return null;
    const d = this.def(id)!;
    if (d.consumable) this.charges[id] = (this.charges[id] ?? 0) + 1;
    else this.owned.push(id);
    return credits - d.price;
  }

  /** Uses one charge of a consumable. */
  use(id: string): boolean {
    if ((this.charges[id] ?? 0) <= 0) return false;
    this.charges[id] -= 1;
    return true;
  }

  /** Sum of a stat over owned gear. */
  total(stat: GearStat): number {
    return this.owned.reduce((s, id) => s + (this.def(id)?.stats[stat] ?? 0), 0);
  }

  /** 1 + total, floored at 0.1. */
  mult(stat: GearStat): number { return Math.max(0.1, 1 + this.total(stat)); }

  snapshot() { return { owned: [...this.owned], charges: { ...this.charges } }; }
  restore(s: { owned: string[]; charges: Record<string, number> }) { this.owned = [...s.owned]; this.charges = { ...s.charges }; }
}
