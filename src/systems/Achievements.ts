// Achievements: the "hard way" record. Plain TypeScript; storage is passed in so tests need no browser.
export interface AchievementDef { id: string; name: string; desc: string; hard?: boolean }

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'wallet', name: 'Accidental Discharge', desc: 'Take Skeeve\'s wallet.' },
  { id: 'cleanSewer', name: 'Clean Sewer', desc: 'Beat the Goblin Commander without losing HP.', hard: true },
  { id: 'thief', name: 'Thief of the Year', desc: 'Steal the Spider General from Brax.' },
  { id: 'twinsFast', name: 'Two Heartbeats, Zero', desc: 'Kill both Shadow Assassins within 20 s of the reveal.', hard: true },
  { id: 'eyeWitness', name: 'Eye Witness', desc: 'Survive the Bone Storm without losing HP.', hard: true },
  { id: 'steadyHand', name: 'Steady Hand', desc: 'Pass Trial 1 on the first attempt.' },
  { id: 'speedSlaughter', name: 'Speed Slaughter', desc: 'Kill the Bone Guardian in under 45 s.', hard: true },
  { id: 'pureRun', name: 'No Grinding', desc: 'Finish the story without the Hunting Grounds.', hard: true },
  { id: 'deathless', name: 'Officially F-rank', desc: 'Finish the story without dying or using a Revive Charm.', hard: true },
  { id: 'farmer', name: 'Honest Farmer', desc: 'Clear 10 waves in one Hunting Grounds trip.' },
  { id: 'sExam', name: 'S-rank, Unofficially', desc: 'Pass the Association\'s S-rank Exam (bonus chapter).', hard: true },
  // Book Two (NEW 2026-12-07).
  { id: 'echoClean', name: 'Mirror, Unbroken', desc: 'Beat the Echo of Jin without losing HP.', hard: true },
  { id: 'overtime', name: 'Overtime', desc: 'Clear every wave of a Hunting Grounds trip (3 x act waves).' },
  { id: 'bookTwo', name: 'S-rank, in Pen', desc: 'Finish Book Two without dying or using a Revive Charm.', hard: true },
  // Book Three (NEW 2026-12-08).
  { id: 'riftClean', name: 'Sky Mender', desc: 'Beat the Rift Tyrant without losing HP.', hard: true },
  { id: 'bugReport', name: 'Bug Report', desc: 'Beat QA Tester #4 in under 60 s.' },
  { id: 'wontFix', name: 'Won\'t Fix', desc: 'Finish Book Three without dying or using a Revive Charm.', hard: true },
  { id: 'sExamClean', name: 'Paperwork Problem', desc: 'Beat the Examiner without the Revive Charm and with under 600 kills in the run.', hard: true },
];

export interface KeyValueStore { get(key: string): string | null; set(key: string, value: string): void }

export class Achievements {
  unlocked = new Set<string>();

  constructor(private store: KeyValueStore | null = null, private key = 'infinite-ammo.achievements') { this.load(); }

  /** Returns true the first time. */
  unlock(id: string): boolean {
    if (!ACHIEVEMENTS.some((a) => a.id === id) || this.unlocked.has(id)) return false;
    this.unlocked.add(id);
    this.save();
    return true;
  }

  has(id: string): boolean { return this.unlocked.has(id); }

  count(hardOnly = false): number { return ACHIEVEMENTS.filter((a) => this.unlocked.has(a.id) && (!hardOnly || a.hard)).length; }

  private load(): void {
    try {
      const raw = this.store?.get(this.key);
      if (raw) for (const id of JSON.parse(raw) as string[]) this.unlocked.add(id);
    } catch { /* corrupt or blocked storage: start empty */ }
  }

  private save(): void {
    try { this.store?.set(this.key, JSON.stringify([...this.unlocked])); } catch { /* storage blocked: keep in memory */ }
  }
}
