// FIX-A (code review R7): keys held right now, by KeyboardEvent.keyCode (the codes Phaser's
// KeyCodes use, so layouts map the same way as Phaser's own Key objects).
// Phaser resets its Key objects when a scene shuts down and the next scene gets no keydown for a
// key that is still held, so a direction held through Perk -> Floor would do nothing until
// re-pressed. This set is kept by window listeners for the whole page and survives scene changes.

const held = new Set<number>();
let installed = false;

/** Start tracking (idempotent; a no-op outside a browser). */
export function installHeldKeys(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('keydown', (e) => { held.add(e.keyCode); });
  window.addEventListener('keyup', (e) => { held.delete(e.keyCode); });
  window.addEventListener('blur', () => { held.clear(); });
}

/** Whether the key with this key code (Phaser.Input.Keyboard.KeyCodes.D etc.) is held down. */
export function isHeld(code: number): boolean {
  return held.has(code);
}
