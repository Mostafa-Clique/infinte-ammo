// The run, step by step. Scenes call flow.next(scene) when they finish.
import type Phaser from 'phaser';
import { PAYDAY, EXAM_PRIZE } from '../config/balance';
import * as S from '../config/script';
import { run } from './RunState';
import { award } from './achieve';

type Step =
  | { kind: 'story'; set: string; pages: () => S.StoryPage[] }
  | { kind: 'act'; act: number }
  | { kind: 'shop' }
  | { kind: 'fn'; fn: () => void }
  | { kind: 'end' };

const STEPS: Step[] = [
  { kind: 'story', set: 'mansion', pages: () => S.INTRO },
  { kind: 'fn', fn: () => run.grantPassive() },
  { kind: 'story', set: 'sewer', pages: () => S.ACT1_INTRO },
  { kind: 'act', act: 1 },
  { kind: 'story', set: 'sewer', pages: () => S.PAYDAY },
  {
    kind: 'fn', fn: () => {
      if (run.flags.shotSkeeve) { run.credits += PAYDAY.wallet; award('wallet'); }
      else run.credits = run.creditsAtActStart + PAYDAY.lowball;
    },
  },
  { kind: 'story', set: 'sewer', pages: () => (run.flags.shotSkeeve ? S.PAYDAY_SHOT : S.PAYDAY_LOWBALL) },
  { kind: 'shop' },
  { kind: 'story', set: 'nest', pages: () => S.ACT2_INTRO },
  { kind: 'act', act: 2 },
  { kind: 'fn', fn: () => { run.credits += EXAM_PRIZE; } },
  { kind: 'story', set: 'nest', pages: () => S.ACT2_OUTRO },
  { kind: 'shop' },
  { kind: 'story', set: 'mansion', pages: () => S.ACT3_INTRO },
  { kind: 'act', act: 3 },
  { kind: 'fn', fn: () => { run.credits += 5000000; } },
  { kind: 'story', set: 'factory', pages: () => S.ACT3_OUTRO },
  { kind: 'shop' },
  { kind: 'act', act: 4 },
  { kind: 'story', set: 'temple', pages: () => S.ACT4_OUTRO },
  { kind: 'act', act: 5 },
  {
    kind: 'fn', fn: () => {
      if (!run.flags.farmed) award('pureRun');
      if (!run.flags.died && !run.flags.usedCharm) award('deathless');
    },
  },
  { kind: 'story', set: 'temple', pages: () => S.ENDING },
  { kind: 'end' },
  // Bonus chapter, offered on the End screen.
  { kind: 'story', set: 'hall', pages: () => S.SEXAM_INTRO },
  { kind: 'act', act: 6 },
  { kind: 'story', set: 'hall', pages: () => S.SEXAM_OUTRO },
  { kind: 'end' },
];

let index = -1;

export const flow = {
  get index() { return index; },
  start(scene: Phaser.Scene): void {
    run.reset();
    index = -1;
    this.next(scene);
  },
  /** Jump to a step (debug / play-test). */
  goto(scene: Phaser.Scene, i: number): void { index = i - 1; this.next(scene); },
  next(scene: Phaser.Scene): void {
    index += 1;
    const step = STEPS[index];
    if (!step) return;
    switch (step.kind) {
      case 'fn': step.fn(); this.next(scene); return;
      case 'story': scene.scene.start('Story', { pages: step.pages(), set: step.set }); return;
      case 'act': scene.scene.start('Act', { act: step.act }); return;
      case 'shop': scene.scene.start('Shop'); return;
      case 'end': scene.scene.start('End'); return;
    }
  },
  steps: STEPS,
};
