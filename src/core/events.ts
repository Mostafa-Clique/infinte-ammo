// Typed event bus. Plain TypeScript, no Phaser import.
import type { EnemyKind, WeaponId } from '../config/balance';

export interface GameEvents {
  enemyKilled: { id: number; kind: EnemyKind; level: number; xp: number; credits: number; boss: boolean; stolen: boolean; x: number; y: number };
  enemyDamaged: { id: number; amount: number; vital: boolean; x: number; y: number };
  playerDamaged: { amount: number; blocked: boolean; hp: number; maxHp: number };
  playerDied: Record<string, never>;
  levelUp: { level: number };
  passiveUnlocked: { index: number; name: string };
  barrierChanged: { layers: number };
  steal: { kind: EnemyKind };
  caption: { text: string; who?: string; time?: number };
  weaponChanged: { id: WeaponId };
  bossBar: { name: string; hp: number; maxHp: number } | null;
  objective: { text: string };
  actComplete: { act: number };
  achievement: { id: string; name: string };
}

type Handler<T> = (payload: T) => void;

export class EventBus<E extends object> {
  private handlers = new Map<keyof E, Set<Handler<never>>>();

  on<K extends keyof E>(name: K, fn: Handler<E[K]>): () => void {
    let set = this.handlers.get(name);
    if (!set) { set = new Set(); this.handlers.set(name, set); }
    set.add(fn as Handler<never>);
    return () => this.off(name, fn);
  }

  off<K extends keyof E>(name: K, fn: Handler<E[K]>): void {
    this.handlers.get(name)?.delete(fn as Handler<never>);
  }

  emit<K extends keyof E>(name: K, payload: E[K]): void {
    const set = this.handlers.get(name);
    if (!set) return;
    for (const fn of [...set]) (fn as Handler<E[K]>)(payload);
  }

  clear(): void { this.handlers.clear(); }
}

export const bus = new EventBus<GameEvents>();
