// The run, step by step. Scenes call flow.next(scene) when they finish.
import type Phaser from 'phaser';
import { PAYDAY, EXAM_PRIZE } from '../config/balance';
import * as S from '../config/script';
import { run } from './RunState';

type Step =
  | { kind: 'story'; pages: () => S.StoryPage[] }
  | { kind: 'act'; act: number }
  | { kind: 'shop' }
  | { kind: 'fn'; fn: () => void }
  | { kind: 'end' };

const STEPS: Step[] = [
  { kind: 'story', pages: () => S.INTRO },
  { kind: 'fn', fn: () => run.grantPassive() },
  { kind: 'story', pages: () => S.ACT1_INTRO },
  { kind: 'act', act: 1 },
  { kind: 'story', pages: () => S.PAYDAY },
  {
    kind: 'fn', fn: () => {
      if (run.flags.shotSkeeve) run.credits += PAYDAY.wallet;
      else run.credits = run.creditsAtActStart + PAYDAY.lowball;
    },
  },
  { kind: 'story', pages: () => (run.flags.shotSkeeve ? S.PAYDAY_SHOT : S.PAYDAY_LOWBALL) },
  { kind: 'shop' },
  { kind: 'story', pages: () => S.ACT2_INTRO },
  { kind: 'act', act: 2 },
  { kind: 'fn', fn: () => { run.credits += EXAM_PRIZE; } },
  { kind: 'story', pages: () => S.ACT2_OUTRO },
  { kind: 'shop' },
  { kind: 'story', pages: () => S.ACT3_INTRO },
  { kind: 'act', act: 3 },
  { kind: 'fn', fn: () => { run.credits += 5000000; } },
  { kind: 'story', pages: () => S.ACT3_OUTRO },
  { kind: 'shop' },
  { kind: 'act', act: 4 },
  { kind: 'story', pages: () => S.ACT4_OUTRO },
  { kind: 'act', act: 5 },
  { kind: 'story', pages: () => S.ENDING },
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
      case 'story': scene.scene.start('Story', { pages: step.pages() }); return;
      case 'act': scene.scene.start('Act', { act: step.act }); return;
      case 'shop': scene.scene.start('Shop'); return;
      case 'end': scene.scene.start('End'); return;
    }
  },
  steps: STEPS,
};
