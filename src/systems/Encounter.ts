// VR story edition: one fight. Foes walk slowly at the player, strike, get knocked back. Plain TypeScript.
import type { FoeSpawn } from './StoryDirector';

export interface FoeStats { hp: number; speed: number; scale: number }
export interface EncounterTuning {
  spawnMin: number; spawnMax: number; spawnArc: number;
  reach: number; knockback: number; maxAlive: number; spawnGap: number;
  vitalMult: number;
  /** Extra reach per unit of scale above 1, so big foes stop before their heads reach the player. */
  reachPerScale: number;
}

export interface Foe {
  id: number; kind: string; x: number; z: number;
  hp: number; maxHp: number; speed: number; scale: number;
  boss: boolean; vital: boolean; decoy: boolean; alive: boolean;
}

export interface Tick { spawned: Foe[]; struck: Foe[]; vanished: Foe[] }

/** Positions are metres on the ground plane; forward is the unit vector the player faces. */
export class Encounter {
  readonly foes: Foe[] = [];
  private pending: FoeSpawn[] = [];
  private nextId = 1;
  private gapLeft = 0;

  constructor(
    spawns: FoeSpawn[],
    private stats: Record<string, FoeStats>,
    private tune: EncounterTuning,
    private rng: () => number = Math.random,
  ) {
    for (const s of spawns) for (let i = 0; i < (s.count ?? 1); i++) this.pending.push({ ...s, count: 1 });
    // Bosses, fixed spots and decoys open the fight; the rest trickle in after them.
    const fixed = (s: FoeSpawn) => !!(s.at || s.boss || s.decoy);
    this.pending = [...this.pending.filter(fixed), ...this.pending.filter((s) => !fixed(s))];
  }

  get alive(): Foe[] { return this.foes.filter((f) => f.alive); }
  /** All real foes down and nobody left waiting. */
  get done(): boolean { return this.pending.length === 0 && !this.foes.some((f) => f.alive && !f.decoy); }

  private spawn(s: FoeSpawn, px: number, pz: number, fx: number, fz: number): Foe {
    const st = this.stats[s.kind];
    if (!st) throw new Error(`unknown foe ${s.kind}`);
    let x: number; let z: number;
    if (s.at) { x = px + s.at[0]; z = pz + s.at[1]; } else {
      const a = Math.atan2(fx, fz) + (this.rng() * 2 - 1) * this.tune.spawnArc;
      const d = this.tune.spawnMin + this.rng() * (this.tune.spawnMax - this.tune.spawnMin);
      x = px + Math.sin(a) * d; z = pz + Math.cos(a) * d;
    }
    const f: Foe = {
      id: this.nextId++, kind: s.kind, x, z, hp: st.hp, maxHp: st.hp, speed: st.speed, scale: st.scale,
      boss: !!s.boss, vital: !!s.vital, decoy: !!s.decoy, alive: true,
    };
    this.foes.push(f);
    return f;
  }

  update(dt: number, px: number, pz: number, fx: number, fz: number): Tick {
    const out: Tick = { spawned: [], struck: [], vanished: [] };
    this.gapLeft -= dt;
    // Bosses and fixed spots arrive together with the opening; the rest trickle in.
    while (this.pending.length && (this.pending[0].at || this.pending[0].boss || this.pending[0].decoy)) {
      out.spawned.push(this.spawn(this.pending.shift()!, px, pz, fx, fz));
    }
    if (this.pending.length && this.gapLeft <= 0 && this.alive.filter((f) => !f.boss).length < this.tune.maxAlive) {
      out.spawned.push(this.spawn(this.pending.shift()!, px, pz, fx, fz));
      this.gapLeft = this.tune.spawnGap;
    }
    for (const f of this.foes) {
      if (!f.alive || f.speed <= 0) continue;
      const dx = px - f.x; const dz = pz - f.z; const d = Math.hypot(dx, dz);
      const reach = this.reachOf(f);
      if (d <= reach) {
        out.struck.push(f);
        const back = this.tune.knockback / Math.max(d, 0.01);
        f.x -= dx * back; f.z -= dz * back;
        continue;
      }
      const step = Math.min(f.speed * dt, d - reach * 0.9);
      f.x += (dx / d) * step; f.z += (dz / d) * step;
    }
    if (this.done) for (const f of this.foes) if (f.alive && f.decoy) { f.alive = false; out.vanished.push(f); }
    return out;
  }

  reachOf(f: Foe): number { return this.tune.reach + Math.max(0, f.scale - 1) * this.tune.reachPerScale; }

  /** A shot landed. Returns true if it killed. */
  hit(id: number, dmg: number, vital = false): boolean {
    const f = this.foes.find((q) => q.id === id);
    if (!f || !f.alive) return false;
    f.hp -= dmg * (vital && f.vital ? this.tune.vitalMult : 1);
    if (f.hp <= 0) { f.hp = 0; f.alive = false; return true; }
    return false;
  }

  /** A barrel went up. Returns the foes it killed. */
  blast(x: number, z: number, r: number, dmg: number): Foe[] {
    const killed: Foe[] = [];
    for (const f of this.alive) if (Math.hypot(f.x - x, f.z - z) <= r && this.hit(f.id, dmg)) killed.push(f);
    return killed;
  }
}
