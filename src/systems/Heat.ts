// Rusty Pump overheating. 0..1; at 1 the gun locks until cooled.
import { HEAT } from '../config/balance';

export class Heat {
  value = 0;
  lockout = 0;

  canFire(): boolean { return this.lockout <= 0; }

  onShot(perShot: number): void {
    if (perShot <= 0) return;
    this.value = Math.min(1, this.value + perShot);
    if (this.value >= 1) this.lockout = HEAT.overheatLockout;
  }

  update(dt: number, inSewage: boolean): void {
    const rate = HEAT.coolPerSec * (inSewage ? HEAT.sewageCoolMult : 1);
    this.value = Math.max(0, this.value - rate * dt);
    if (this.lockout > 0) {
      this.lockout -= dt * (inSewage ? HEAT.sewageCoolMult : 1);
      if (this.lockout <= 0) this.value = Math.min(this.value, 0.5);
    }
  }
}
