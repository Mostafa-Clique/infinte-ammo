// Shared touch-control state. HudScene writes it, ActScene reads it. Plain TypeScript.
import { TOUCH } from '../config/balance';

export interface Stick { id: number; ox: number; oy: number; x: number; y: number }

export const touch = {
  enabled: false,
  move: null as Stick | null,
  aim: null as Stick | null,
  dashQueued: false,
  switchQueued: false,
};

/** Stick vector in -1..1 with a dead zone; magnitude is clamped to 1. */
export function stickVector(s: Stick | null): { x: number; y: number; mag: number } {
  if (!s) return { x: 0, y: 0, mag: 0 };
  const dx = s.x - s.ox; const dy = s.y - s.oy;
  const d = Math.hypot(dx, dy);
  if (d < TOUCH.deadZone) return { x: 0, y: 0, mag: 0 };
  const mag = Math.min(1, (d - TOUCH.deadZone) / (TOUCH.radius - TOUCH.deadZone));
  return { x: (dx / d) * mag, y: (dy / d) * mag, mag };
}

/** Turn touch mode on the first time a finger touches the screen. */
export function installTouchDetect(): void {
  if (typeof window === 'undefined') return;
  const on = () => { touch.enabled = true; };
  if (window.matchMedia?.('(pointer: coarse)').matches) touch.enabled = true;
  window.addEventListener('touchstart', on, { passive: true });
}

const portraitQuery = typeof window !== 'undefined' ? window.matchMedia?.('(orientation: portrait) and (pointer: coarse)') : undefined;

/** True on a phone held upright: gameplay waits until it is turned sideways. */
export function portraitPhone(): boolean {
  return !!portraitQuery?.matches;
}
