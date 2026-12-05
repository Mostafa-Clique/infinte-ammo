import Phaser from 'phaser';
import { run } from '../core/RunState';
import { flow } from '../core/flow';
import { button, text, W } from './ui';

export class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0d0d14);
    const s = run.score;
    const p = run.passives;
    text(this, W / 2, 90, 'RUN COMPLETE', 56, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5);
    const lines = [
      `Score: ${s.points.toLocaleString()}`,
      `Kills: ${s.kills}    Bosses: ${s.bosses}    Steals: ${s.steals}`,
      `Damage +${Math.round((p.damageMult() - 1) * 100)}%    Range +${Math.round((p.rangeMult() - 1) * 100)}%`,
      `Barrier peak: ${run.barrier.peak} layers    Max HP: ${run.maxHp}`,
      `Credits: ${run.credits.toLocaleString()}`,
      '',
      `Rank: ${s.rank()}   (officially: F)`,
    ];
    lines.forEach((l, i) => text(this, W / 2, 190 + i * 44, l, 26, i === 6 ? '#f0c040' : '#ffffff').setOrigin(0.5));
    button(this, W / 2, 600, 'Play again', () => flow.start(this), 300);
  }
}
