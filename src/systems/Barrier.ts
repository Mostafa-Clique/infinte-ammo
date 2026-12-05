// Kinetic Barrier layers. Each layer blocks one hit completely.
export class Barrier {
  layers = 0;
  peak = 0;
  private drainCarry = 0;

  add(n: number): void { this.layers += n; this.peak = Math.max(this.peak, this.layers); }

  /** Try to block a hit. True = blocked (one layer used). */
  absorb(): boolean {
    if (this.layers <= 0) return false;
    this.layers -= 1;
    return true;
  }

  /** Continuous drain (layers per second). Returns the layers removed this step. */
  drain(rate: number, dt: number): number {
    this.drainCarry += rate * dt;
    let removed = 0;
    while (this.drainCarry >= 1 && this.layers > 0) { this.layers -= 1; this.drainCarry -= 1; removed++; }
    if (this.layers === 0) this.drainCarry = Math.min(this.drainCarry, 1);
    return removed;
  }
}
