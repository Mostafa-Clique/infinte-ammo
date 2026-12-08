// The run, step by step. Scenes call flow.next(scene) when they finish.
import type Phaser from 'phaser';
import { PAYDAY, EXAM_PRIZE } from '../config/balance';
import * as S from '../config/script';
import { run } from './RunState';
import { award, browserStore } from './achieve';
import { ARENAS } from '../config/arenas';
import { SaveSlot, type SaveData } from '../systems/SaveGame';

type RunJSON = ReturnType<typeof run.toJSON>;
/** First step of the bonus chapter in save version 1; version 2 put the mall and its page in front of it. */
const V1_BONUS = 24;
const slot = new SaveSlot<RunJSON>(typeof window === 'undefined' ? null : browserStore(), 'infinite-ammo.save',
  (step, v) => (v === 1 ? (step >= V1_BONUS ? step + 2 : step) : null));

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
  { kind: 'story', set: 'sewer', pages: () => S.PAYDAY(run.score.kills) },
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
  // Bonus chapter, offered on the End screen. The mall after Act 5 first (NEW 2026-12-07: grinding after every act).
  { kind: 'story', set: 'hall', pages: () => S.BOOK2_MALL },
  { kind: 'shop' },
  { kind: 'story', set: 'hall', pages: () => S.SEXAM_INTRO },
  { kind: 'act', act: 6 },
  { kind: 'story', set: 'hall', pages: () => S.SEXAM_OUTRO },
  { kind: 'end' },
  // Book Two (NEW 2026-12-07), offered on the End screen after the exam. Appended, so saves keep their steps.
  { kind: 'shop' },
  { kind: 'story', set: 'ruins', pages: () => S.BOOK2_INTRO },
  { kind: 'act', act: 7 },
  { kind: 'story', set: 'ruins', pages: () => S.ACT7_OUTRO },
  { kind: 'shop' },
  { kind: 'story', set: 'vault', pages: () => S.ACT8_INTRO },
  { kind: 'act', act: 8 },
  { kind: 'story', set: 'vault', pages: () => S.ACT8_OUTRO },
  { kind: 'shop' },
  { kind: 'act', act: 9 },
  { kind: 'story', set: 'armory', pages: () => S.BOOK2_ENDING },
  { kind: 'end' },
  // Book Three (NEW 2026-12-08), offered on the End screen after Book Two. Appended, so saves keep their steps.
  { kind: 'shop' },
  { kind: 'story', set: 'rift', pages: () => S.BOOK3_INTRO },
  { kind: 'act', act: 10 },
  { kind: 'story', set: 'rift', pages: () => S.ACT10_OUTRO },
  { kind: 'shop' },
  { kind: 'story', set: 'debug', pages: () => S.ACT11_INTRO },
  { kind: 'act', act: 11 },
  { kind: 'story', set: 'debug', pages: () => S.ACT11_OUTRO },
  { kind: 'shop' },
  { kind: 'act', act: 12 },
  { kind: 'story', set: 'heaven', pages: () => S.BOOK3_ENDING },
  { kind: 'end' },
];

let index = -1;

const book = (act: number) => (act >= 10 ? 'Book Three, ' : act >= 7 ? 'Book Two, ' : '');

/** What the save slot calls a step, e.g. "Act 2: Mutant Spider Nest". */
function stepLabel(i: number): string {
  const st = STEPS[i];
  if (!st) return '';
  if (st.kind === 'act') return st.act === 6 ? 'Bonus: the S-rank Exam' : `${book(st.act)}Act ${st.act}: ${ARENAS[st.act].name}`;
  if (st.kind === 'shop') return `Awakened Mall, after Act ${run.act}`;
  if (st.kind === 'end') return 'Run complete';
  const nextAct = STEPS.slice(i).find((x) => x.kind === 'act') as { act: number } | undefined;
  if (!nextAct) return 'The ending';
  return nextAct.act === 6 ? 'Bonus: the S-rank Exam (story)' : `${book(nextAct.act)}Act ${nextAct.act} (story)`;
}

export const flow = {
  get index() { return index; },
  start(scene: Phaser.Scene): void {
    run.reset();
    index = -1;
    this.next(scene);
  },
  /** Jump to a step (debug / play-test). */
  goto(scene: Phaser.Scene, i: number): void { index = i - 1; this.next(scene); },
  /** The save on this browser, if any. */
  saved(): SaveData<RunJSON> | null { return slot.read(); },
  /** Autosave at the current step (act steps save the state the act starts from). */
  save(): void {
    const st = STEPS[index];
    if (!st || st.kind === 'fn') return;
    slot.write(index, stepLabel(index), run.toJSON());
  },
  /** Resume the saved run. */
  resume(scene: Phaser.Scene): boolean {
    const d = slot.read();
    if (!d) return false;
    run.reset();
    run.fromJSON(d.run);
    index = d.step - 1;
    this.next(scene);
    return true;
  },
  next(scene: Phaser.Scene): void {
    index += 1;
    const step = STEPS[index];
    if (!step) return;
    if (step.kind !== 'fn') this.save();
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
