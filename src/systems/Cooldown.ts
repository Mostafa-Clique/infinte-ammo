export class Cooldown {
  left = 0;
  constructor(public duration: number) {}
  ready(): boolean { return this.left <= 0; }
  trigger(duration = this.duration): void { this.left = duration; }
  update(dt: number): void { if (this.left > 0) this.left -= dt; }
}
