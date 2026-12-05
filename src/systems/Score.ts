import { SCORE } from '../config/balance';

export class Score {
  points = 0;
  kills = 0;
  steals = 0;
  bosses = 0;

  onKill(level: number, boss: boolean, stolen: boolean): void {
    this.kills += 1;
    this.points += SCORE.perKillPerLevel * level;
    if (boss) { this.bosses += 1; this.points += SCORE.boss; }
    if (stolen) { this.steals += 1; this.points += SCORE.steal; }
  }

  rank(): string {
    const p = this.points;
    if (p >= 250000) return 'S';
    if (p >= 150000) return 'A';
    if (p >= 90000) return 'B';
    if (p >= 50000) return 'C';
    if (p >= 20000) return 'D';
    return 'F';
  }

  snapshot() { return { points: this.points, kills: this.kills, steals: this.steals, bosses: this.bosses }; }
  restore(s: ReturnType<Score['snapshot']>) { Object.assign(this, s); }
}
