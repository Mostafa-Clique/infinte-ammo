import Phaser from 'phaser';
import { run } from '../core/RunState';
import { flow } from '../core/flow';
import { achievements } from '../core/achieve';
import { ACHIEVEMENTS } from '../systems/Achievements';
import { button, panel, text, W } from './ui';
import { touch } from '../core/touch';
import { bus } from '../core/events';

/** Flow indexes of the End screens: the story, the bonus exam, Book Two. */
const ENDS = flow.steps.map((st, i) => (st.kind === 'end' ? i : -1)).filter((i) => i >= 0);

export class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0d0d14);
    bus.emit('line', null);
    bus.emit('mood', { mood: 'end' });
    const s = run.score;
    const p = run.passives;
    const stage = Math.max(0, ENDS.indexOf(flow.index));
    const title = ['RUN COMPLETE', 'S-RANK (IN PENCIL)', 'S-RANK (IN PEN)', 'WON\'T FIX'][stage] ?? 'RUN COMPLETE';
    text(this, W / 2, 56, title, 46, '#f0c040', { fontStyle: 'bold' }).setOrigin(0.5);
    const lines = [
      `Score ${s.points.toLocaleString()}    Kills ${s.kills}    Bosses ${s.bosses}    Steals ${s.steals}`,
      `Damage +${Math.round((p.damageMult() - 1) * 100)}%    Range +${Math.round((p.rangeMult() - 1) * 100)}%    Barrier peak ${run.barrier.peak}    Max HP ${run.maxHp}`,
      `Credits ${run.credits.toLocaleString()}    Rank: ${s.rank()}   (officially: F)`,
    ];
    lines.forEach((l, i) => text(this, W / 2, 112 + i * 30, l, 18, i === 2 ? '#f0c040' : '#ffffff').setOrigin(0.5));

    // Achievements board.
    const g = this.add.graphics();
    panel(g, 90, 214, W - 180, 350, 0.8);
    text(this, 110, 226, `ACHIEVEMENTS  ${achievements.count()} / ${ACHIEVEMENTS.length}   (hard way: ${achievements.count(true)} / ${ACHIEVEMENTS.filter((a) => a.hard).length})`, 17, '#f0c040', { fontStyle: 'bold' });
    const colW = (W - 220) / 3;
    ACHIEVEMENTS.forEach((a, i) => {
      const col = i % 3; const row = Math.floor(i / 3);
      const x = 110 + col * colW; const y = 256 + row * 49;
      const got = achievements.has(a.id);
      g.fillStyle(got ? 0xf0c040 : 0x2a2a34, 1).fillCircle(x + 8, y + 12, 7);
      text(this, x + 24, y, `${a.name}${a.hard ? '  [HARD]' : ''}`, 15, got ? '#ffffff' : '#7a7a86', { fontStyle: 'bold' });
      // Touch screens scale small text 1.5x, which overflows this grid: show names only there.
      if (!touch.enabled) text(this, x + 24, y + 19, a.desc, 12, got ? '#c8c8c8' : '#5a5a66', { wordWrap: { width: colW - 34 } });
    });

    const more = ['Bonus chapter: the S-rank Exam (hard)', 'Book Two: the Ruins Map (Acts 7 to 9)', 'Book Three: the Patch Notes (Acts 10 to 12)'][stage];
    if (more) {
      button(this, W / 2 - 200, 610, more, () => flow.next(this), 440);
      button(this, W / 2 + 260, 610, 'Play again', () => flow.start(this), 240);
    } else button(this, W / 2, 610, 'Play again', () => flow.start(this), 300);
  }
}
