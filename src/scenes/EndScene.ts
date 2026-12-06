import Phaser from 'phaser';
import { run } from '../core/RunState';
import { flow } from '../core/flow';
import { achievements } from '../core/achieve';
import { ACHIEVEMENTS } from '../systems/Achievements';
import { button, panel, text, W } from './ui';

/** Flow index of the first End screen; the bonus chapter follows it. */
const FIRST_END = flow.steps.findIndex((st) => st.kind === 'end');

export class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0d0d14);
    const s = run.score;
    const p = run.passives;
    const bonusDone = flow.index > FIRST_END;
    text(this, W / 2, 56, bonusDone ? 'S-RANK (IN PENCIL)' : 'RUN COMPLETE', 46, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5);
    const lines = [
      `Score ${s.points.toLocaleString()}    Kills ${s.kills}    Bosses ${s.bosses}    Steals ${s.steals}`,
      `Damage +${Math.round((p.damageMult() - 1) * 100)}%    Range +${Math.round((p.rangeMult() - 1) * 100)}%    Barrier peak ${run.barrier.peak}    Max HP ${run.maxHp}`,
      `Credits ${run.credits.toLocaleString()}    Rank: ${s.rank()}   (officially: F)`,
    ];
    lines.forEach((l, i) => text(this, W / 2, 112 + i * 30, l, 18, i === 2 ? '#f0c040' : '#ffffff').setOrigin(0.5));

    // Achievements board.
    const g = this.add.graphics();
    panel(g, 90, 214, W - 180, 330, 0.8);
    text(this, 110, 226, `ACHIEVEMENTS  ${achievements.count()} / ${ACHIEVEMENTS.length}   (hard way: ${achievements.count(true)} / ${ACHIEVEMENTS.filter((a) => a.hard).length})`, 17, '#f0c040', { fontStyle: 'bold' });
    ACHIEVEMENTS.forEach((a, i) => {
      const col = i % 2; const row = Math.floor(i / 2);
      const x = 110 + col * 540; const y = 262 + row * 46;
      const got = achievements.has(a.id);
      g.fillStyle(got ? 0xf0c040 : 0x2a2a34, 1).fillCircle(x + 8, y + 12, 7);
      text(this, x + 24, y, `${a.name}${a.hard ? '  [HARD]' : ''}`, 15, got ? '#ffffff' : '#7a7a86', { fontStyle: 'bold' });
      text(this, x + 24, y + 19, a.desc, 12, got ? '#c8c8c8' : '#5a5a66');
    });

    if (!bonusDone) {
      button(this, W / 2 - 200, 610, 'Bonus chapter: the S-rank Exam (hard)', () => flow.next(this), 440);
      button(this, W / 2 + 260, 610, 'Play again', () => flow.start(this), 240);
    } else button(this, W / 2, 610, 'Play again', () => flow.start(this), 300);
  }
}
