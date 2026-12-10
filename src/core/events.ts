// Typed event bus. Plain TypeScript, no Phaser import.
import type { EnemyKind, WeaponId } from '../config/balance';
import type { Mood } from '../config/music';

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
  // Audio cues (NEW 2026-12-10). Scenes announce what happened; src/audio/game.ts decides how it sounds.
  shot: { weapon: WeaponId };
  dash: Record<string, never>;
  explosion: { big: boolean };
  mood: { mood: Mood };
  /** A dialogue line is on screen (story page, cutscene, caption): speak it (text = the words to say). null stops speech. */
  line: { who?: string; text: string } | null;
  /** Lines about to be said (a story scene, a cutscene): their recordings are fetched ahead. */
  upcoming: { who?: string; text: string }[];
  ui: { kind: 'click' | 'buy' | 'spin' | 'land' | 'pause' };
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
