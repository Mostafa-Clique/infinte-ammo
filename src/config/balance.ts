// Every tunable number lives here. 1 metre = 32 px.
export const M = 32;

/** Camera zoom on desktop (sprites are 32 px pixel art). */
export const CAMERA_ZOOM = 1.25;

export const PLAYER = {
  maxHp: 110,
  radius: 12,
  speed: 4.2 * M,          // px/s
  dashDistance: 3.5 * M,
  dashTime: 0.14,          // s
  dashCooldown: 1.5,       // s
  hitInvuln: 0.6,          // s of invulnerability after a hit
};

/** Cumulative XP needed to BE at level n (index = level). Level 1 = 0 XP. */
export const XP_TABLE = [0, 0, 8, 20, 40, 150, 230, 330, 440, 560, 720, 900, 1150];
export const LEVEL_CAP_RUN = 12;
/** A level-up refills HP (the system is generous). */
export const LEVEL_UP_HEAL = true;
export const LEVEL_CAP_F = 30;
export const LEVEL_CAP_SPIRIT = 60;

export const PASSIVE_NUM = {
  rangePctPerKill: 1,
  damagePctPerKill: 1,
  lifeHealPerKill: 100,
  lifeMaxHpPerKill: 2,
  gazeEveryNthHit: 3,
  gazeVitalBossPct: 0.35,       // of boss max HP
  perceptionBase: 6 * M,
  perceptionPerKill: 0.1 * M,
  perceptionMax: 30 * M,
  barrierPerKill: 1,
  warpTurnRate: 5,              // rad/s homing
  warpHomingRange: 7 * M,
  meleeRange: 1.6 * M,
  meleeDamage: 45,
  meleeCooldown: 0.3,
  dashDamage: 80,
  strengthPctPerKill: 1,
  agilityPctPerKill: 0.5,
  fireRateCapMult: 3,
  speedCapMult: 1.8,
};

export type WeaponId = 'pump' | 'storm' | 'nova' | 'longwind' | 'silver';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  damage: number;
  pellets: number;
  spread: number;      // radians total
  rate: number;        // shots per second
  range: number;       // px
  speed: number;       // bullet px/s
  heatPerShot: number; // 0 = never overheats
  price: number;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  pump:     { id: 'pump', name: 'Rusty Pump', damage: 9, pellets: 6, spread: 0.35, rate: 1.7, range: 8 * M, speed: 900, heatPerShot: 1 / 12, price: 0 },
  storm:    { id: 'storm', name: 'Storm Shotgun', damage: 8, pellets: 8, spread: 0.45, rate: 3, range: 12 * M, speed: 1000, heatPerShot: 0, price: 24000 },
  nova:     { id: 'nova', name: 'Nova Pistol', damage: 22, pellets: 1, spread: 0.03, rate: 4, range: 18 * M, speed: 1300, heatPerShot: 0, price: 10000 },
  longwind: { id: 'longwind', name: 'Longwind Sniper', damage: 140, pellets: 1, spread: 0, rate: 0.9, range: 40 * M, speed: 2600, heatPerShot: 0, price: 60000 },
  silver:   { id: 'silver', name: 'Silver Soul', damage: 180, pellets: 1, spread: 0, rate: 3, range: 30 * M, speed: 2000, heatPerShot: 0, price: 0 },
};

export const HEAT = {
  coolPerSec: 0.35,
  sewageCoolMult: 3,
  overheatLockout: 1.2, // s with no firing once heat hits 1
};

/** Gear in the Awakened Mall. Stats add up: damage 0.15 = +15% gun damage. heat < 0 = pump heats slower.
 *  NEW 2026-12-06 (Mostafa: more shop choices). */
export type GearStat = 'damage' | 'range' | 'speed' | 'heat' | 'maxHp';
export interface GearDef {
  id: string; name: string; desc: string; price: number; icon: string; minAct: number;
  stats: Partial<Record<GearStat, number>>;
  /** Consumable: bought again after use, at most `max` held. */
  consumable?: boolean; max?: number;
}
export const SHOP_ITEMS: GearDef[] = [
  { id: 'suit', name: 'Tactical Suit', desc: '+30 max HP', price: 5000, icon: 'icons/armour', minAct: 1, stats: { maxHp: 30 } },
  { id: 'cooler', name: 'Cryo Sleeve', desc: 'Rusty Pump heats 40% slower', price: 3000, icon: 'icons/evocations', minAct: 1, stats: { heat: -0.4 } },
  { id: 'boots', name: 'Sprint Boots', desc: '+12% move speed', price: 15000, icon: 'icons/status_hasted', minAct: 1, stats: { speed: 0.12 } },
  { id: 'barrel', name: 'Long Barrel', desc: '+15% range, every gun', price: 20000, icon: 'icons/crossbows', minAct: 1, stats: { range: 0.15 } },
  { id: 'hollow', name: 'Hollow Points', desc: '+15% damage, every gun', price: 40000, icon: 'icons/status_might', minAct: 2, stats: { damage: 0.15 } },
  { id: 'plates', name: 'Ceramic Plates', desc: '+80 max HP', price: 80000, icon: 'icons/shields', minAct: 2, stats: { maxHp: 80 } },
  { id: 'charm', name: 'Revive Charm', desc: 'Cheat death once: back up at full HP', price: 30000, icon: 'icons/status_heart', minAct: 1, stats: {}, consumable: true, max: 1 },
  // NEW 2026-12-07 (Mostafa: new shop items for the new acts). Priced against Act 3's 5M payout and Book Two loot.
  { id: 'scope', name: 'Spirit Scope', desc: '+25% range, every gun', price: 1200000, icon: 'icons/slings', minAct: 5, stats: { range: 0.25 } },
  { id: 'exo', name: 'Exo Frame', desc: '+300 max HP', price: 2000000, icon: 'icons/dodging', minAct: 6, stats: { maxHp: 300 } },
  { id: 'chamber', name: 'Overclock Chamber', desc: '+25% damage, every gun', price: 3000000, icon: 'icons/fighting', minAct: 6, stats: { damage: 0.25 } },
  // NEW 2026-12-08 (Book Three stock).
  { id: 'riftLens', name: 'Rift Lens', desc: '+30% range, every gun', price: 6000000, icon: 'icons/necromancy', minAct: 9, stats: { range: 0.3 } },
  { id: 'patchVest', name: 'Patch Vest', desc: '+600 max HP', price: 8000000, icon: 'icons/unarmed_combat', minAct: 9, stats: { maxHp: 600 } },
  { id: 'hotfix', name: 'Hotfix Rounds', desc: '+30% damage, every gun', price: 12000000, icon: 'icons/throwing', minAct: 10, stats: { damage: 0.3 } },
  { id: 'wings', name: 'Admin Wings', desc: '+12% speed and +400 max HP', price: 16000000, icon: 'icons/stabbing', minAct: 11, stats: { speed: 0.12, maxHp: 400 } },
  { id: 'wraps', name: 'Sandstrider Wraps', desc: '+10% speed and +200 max HP', price: 4000000, icon: 'icons/translocations', minAct: 7, stats: { speed: 0.1, maxHp: 200 } },
];

/** Hunting Grounds (optional farming between acts). NEW 2026-12-06. */
export const HUNT = {
  baseWave: 10,        // enemies in the first wave
  wavePlus: 4,         // more each wave
  waveCap: 40,
  eliteEvery: 3,       // every Nth wave adds tougher mobs
  restBetween: 3,      // s between waves
  hpScalePerWave: 0.06,
};

/** Which enemies each Hunting Grounds area sends (by act). */
export const HUNT_MOBS: Record<number, { base: EnemyKind[]; elite: EnemyKind[] }> = {
  1: { base: ['goblin', 'goblin', 'goblinWarrior'], elite: ['goblinWarrior'] },
  2: { base: ['worker', 'worker', 'spiderling'], elite: ['spinner', 'poison'] },
  3: { base: ['thug'], elite: ['elite'] },
  5: { base: ['boneBeast', 'boneBeast', 'elite'], elite: ['bodyguard'] },
  6: { base: ['elite', 'elite', 'bodyguard'], elite: ['crow'] },
  7: { base: ['mummy', 'mummy', 'mummyPriest'], elite: ['tombGuardian'] },
  8: { base: ['crystalGuardian', 'phantom', 'hollowArmour'], elite: ['crystalGuardian'] },
  9: { base: ['enforcer', 'drone', 'drone'], elite: ['armoryGolem'] },
  10: { base: ['riftImp', 'riftImp', 'riftFiend'], elite: ['hellwing'] },
  11: { base: ['glitch', 'bug', 'lagSpike'], elite: ['glitch'] },
};

/** Grinding allowance and the power curve. CHANGED 2026-12-07 (Mostafa): the Hunting Grounds after Act N
 *  hold 3 x N waves (was endless), and Book Two acts scale to a player who cleared every one of them.
 *  storyKills = rough kills inside each act without farming (from the play-test logs) for the model. */
export const GRIND = {
  wavesPerAct: 3,
  storyKills: { 1: 60, 2: 100, 3: 25, 4: 220, 5: 50, 6: 45, 7: 170, 8: 150, 9: 160, 10: 170, 11: 170, 12: 170 } as Record<number, number>,
  /** Acts followed by the Awakened Mall (and so by a Hunting Grounds trip). */
  shopAfter: [1, 2, 3, 5, 6, 7, 8, 9, 10, 11],
  /** Book Two enemies are written at 1x; these acts scale them to the expected player. */
  scaledFrom: 7,
  /** Enemy counts are written for this act; later acts get sqrt(power growth) more. */
  densityRefAct: 7,
  /** Kinetic Barrier: in Book Two a blocked hit costs 1 layer per this many expected kills (the barrier grows a layer a kill). */
  killsPerLayerCost: 60,
  /** Book Two: Weakness Gaze procs take this share of a mob's max HP instead of killing it (so mob life scales too). */
  gazePct: 0.34,
  /** Most enemies a Book Two summoner calls in per fight (keeps the grind allowance honest). */
  summonMax: 24,
};

export const STEAL_THRESHOLD = 0.3; // single hit >= 30% of max HP claims everything

export const SCORE = {
  perKillPerLevel: 10,
  boss: 5000,
  steal: 10000,
};

export const STORM = {
  duration: 75,          // s
  drainMin: 2,           // layers/s
  drainMax: 5,
  hpDrainPerSec: 14,     // when no layers left
  spawnPerSec: 3.2,
};

export const TRIAL1 = { targets: 40, time: 60, hop: 1.4 };

export type EnemyKind =
  | 'goblin' | 'goblinWarrior' | 'goblinCommander'
  | 'worker' | 'spinner' | 'poison' | 'general' | 'twin' | 'queen' | 'spiderling'
  | 'thug' | 'tiger' | 'ghostHand' | 'clone' | 'bloodRaven'
  | 'boneBeast'
  | 'target' | 'guardian' | 'elite' | 'crow' | 'warden' | 'bodyguard' | 'uncle'
  | 'celeste' | 'examiner'
  // Book Two (NEW 2026-12-07). Stats are at 1x: Book Two acts multiply them by the power curve.
  | 'mummy' | 'mummyPriest' | 'tombGuardian' | 'merc' | 'braxMech' | 'pharaoh'
  | 'crystalGuardian' | 'phantom' | 'hollowArmour' | 'echo'
  | 'enforcer' | 'drone' | 'armoryGolem' | 'titan' | 'malvane'
  // Book Three (NEW 2026-12-08), also at 1x.
  | 'riftImp' | 'hellwing' | 'riftFiend' | 'riftHerald' | 'riftTyrant'
  | 'glitch' | 'bug' | 'lagSpike' | 'qaTester' | 'patchDaemon'
  | 'moderator' | 'cherub' | 'daeva' | 'ophan' | 'admin';

export type Behaviour = 'chase' | 'ranged' | 'charger' | 'stealth' | 'summoner' | 'static' | 'hopper' | 'coward';

export interface EnemyDef {
  name: string;
  hp: number;
  speed: number;
  damage: number;     // contact or projectile damage
  radius: number;
  xp: number;
  credits: number;
  level: number;
  color: number;
  behaviour: Behaviour;
  boss?: boolean;
  armour?: number;    // flat reduction before penetration
  fireRate?: number;  // ranged shots/s
  projSpeed?: number;
  projRadius?: number;
  slows?: boolean;
  poisons?: boolean;
  /** Weakness Gaze shows no vital spot (bonus exam bosses). */
  noVital?: boolean;
  /** Summoners: what they call in and how many each time (default spiderlings x BOSS.summonCount). */
  summons?: EnemyKind; summonCount?: number;
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  goblin:          { name: 'Goblin', hp: 30, speed: 2.6 * M, damage: 5, radius: 11, xp: 1, credits: 200, level: 1, color: 0x8fd04a, behaviour: 'chase' },
  goblinWarrior:   { name: 'Goblin Warrior', hp: 90, speed: 2.2 * M, damage: 14, radius: 15, xp: 6, credits: 1000, level: 2, color: 0x3f7a2a, behaviour: 'chase', armour: 3 },
  goblinCommander: { name: 'Goblin Commander', hp: 900, speed: 2.0 * M, damage: 22, radius: 30, xp: 40, credits: 15000, level: 3, color: 0x2d5a1f, behaviour: 'charger', boss: true, armour: 4 },
  worker:          { name: 'Worker Spider', hp: 22, speed: 3.4 * M, damage: 6, radius: 10, xp: 1, credits: 50, level: 1, color: 0x8a5a9a, behaviour: 'chase' },
  spinner:         { name: 'Web Spinner', hp: 45, speed: 2.0 * M, damage: 4, radius: 12, xp: 4, credits: 100, level: 2, color: 0xd8d8e8, behaviour: 'ranged', fireRate: 0.6, projSpeed: 220, projRadius: 8, slows: true },
  poison:          { name: 'Poison Spider', hp: 60, speed: 2.8 * M, damage: 8, radius: 12, xp: 5, credits: 150, level: 3, color: 0x5ad05a, behaviour: 'chase', poisons: true },
  general:         { name: 'Spider General', hp: 6000, speed: 1.6 * M, damage: 25, radius: 34, xp: 120, credits: 30000, level: 6, color: 0x7a1f6a, behaviour: 'charger', boss: true, armour: 12 },
  twin:            { name: 'Shadow Assassin', hp: 700, speed: 4.5 * M, damage: 18, radius: 12, xp: 40, credits: 8000, level: 8, color: 0x303048, behaviour: 'stealth' },
  queen:           { name: 'Spider Queen', hp: 3500, speed: 1.2 * M, damage: 30, radius: 44, xp: 220, credits: 100000, level: 10, color: 0xb02a7a, behaviour: 'summoner', boss: true, armour: 10 },
  spiderling:      { name: 'Bloodthirst Spider', hp: 80, speed: 3.6 * M, damage: 10, radius: 11, xp: 3, credits: 100, level: 7, color: 0xa02020, behaviour: 'chase', armour: 5 },
  thug:            { name: 'Tiger Thug', hp: 120, speed: 2.4 * M, damage: 9, radius: 13, xp: 6, credits: 1500, level: 6, color: 0x9a6a3a, behaviour: 'ranged', fireRate: 0.8, projSpeed: 420, projRadius: 4 },
  tiger:           { name: 'Iron Tiger', hp: 1800, speed: 2.4 * M, damage: 30, radius: 26, xp: 60, credits: 40000, level: 30, color: 0xd08a20, behaviour: 'charger', boss: true, armour: 8 },
  ghostHand:       { name: 'Ghost Hand', hp: 1600, speed: 4.2 * M, damage: 26, radius: 13, xp: 70, credits: 500000, level: 40, color: 0x404060, behaviour: 'stealth', boss: true },
  clone:           { name: 'Shadow Clone', hp: 1, speed: 4.2 * M, damage: 0, radius: 13, xp: 0, credits: 0, level: 1, color: 0x404060, behaviour: 'stealth' },
  bloodRaven:      { name: 'Blood Raven', hp: 2200, speed: 3.6 * M, damage: 34, radius: 15, xp: 70, credits: 0, level: 40, color: 0x8a1020, behaviour: 'charger', boss: true },
  boneBeast:       { name: 'Bone Beast', hp: 160, speed: 3.0 * M, damage: 12, radius: 14, xp: 5, credits: 500, level: 20, color: 0xe8e0c8, behaviour: 'chase', armour: 20 },
  target:          { name: 'Target', hp: 1, speed: 0, damage: 0, radius: 16, xp: 0, credits: 0, level: 1, color: 0xc0c0ff, behaviour: 'hopper' },
  guardian:        { name: 'Lord Ancient Bone Guardian', hp: 20000, speed: 1.3 * M, damage: 40, radius: 48, xp: 0, credits: 0, level: 50, color: 0xd8d0b0, behaviour: 'charger', boss: true, armour: 60 },
  elite:           { name: 'Family Elite', hp: 400, speed: 2.4 * M, damage: 16, radius: 14, xp: 10, credits: 5000, level: 25, color: 0x6aa0e0, behaviour: 'ranged', fireRate: 0.5, projSpeed: 260, projRadius: 14, slows: true },
  crow:            { name: 'Night Crow', hp: 900, speed: 4.4 * M, damage: 22, radius: 13, xp: 30, credits: 20000, level: 35, color: 0x202030, behaviour: 'stealth' },
  warden:          { name: 'Grave Warden', hp: 9000, speed: 3.2 * M, damage: 36, radius: 22, xp: 0, credits: 0, level: 48, color: 0x101018, behaviour: 'charger', boss: true, armour: 30 },
  bodyguard:       { name: 'Bodyguard', hp: 1500, speed: 1.8 * M, damage: 20, radius: 18, xp: 20, credits: 0, level: 30, color: 0x505050, behaviour: 'chase', armour: 10 },
  // Bonus chapter (NEW 2026-12-06): the Association's S-rank Exam.
  celeste:         { name: 'Celeste Harlow, S-rank', hp: 30000, noVital: true, speed: 3.2 * M, damage: 22, radius: 15, xp: 0, credits: 0, level: 45, color: 0xc0e8ff, behaviour: 'ranged', boss: true, fireRate: 1.6, projSpeed: 360, projRadius: 12, slows: true },
  examiner:        { name: 'Examiner Vos, the Iron Saint', hp: 90000, noVital: true, speed: 2.3 * M, damage: 45, radius: 30, xp: 0, credits: 0, level: 70, color: 0xb0b0c8, behaviour: 'charger', boss: true, armour: 40 },
  // Book Two, at 1x (scaled per act by PowerCurve: HP x expected damage, hits x expected max HP / 110).
  mummy:           { name: 'Sand Mummy', hp: 420, speed: 2.4 * M, damage: 5, radius: 12, xp: 2, credits: 6000, level: 60, color: 0xc8b070, behaviour: 'chase' },
  mummyPriest:     { name: 'Tomb Priest', hp: 520, speed: 1.8 * M, damage: 4, radius: 12, xp: 3, credits: 9000, level: 62, color: 0x9a7a40, behaviour: 'ranged', fireRate: 0.7, projSpeed: 300, projRadius: 8 },
  tombGuardian:    { name: 'Tomb Guardian', hp: 1400, speed: 2.0 * M, damage: 9, radius: 15, xp: 6, credits: 20000, level: 65, color: 0xb09050, behaviour: 'chase', armour: 40 },
  merc:            { name: 'Tolle Mercenary', hp: 600, speed: 2.4 * M, damage: 4, radius: 13, xp: 4, credits: 12000, level: 60, color: 0x8a6a4a, behaviour: 'ranged', fireRate: 0.9, projSpeed: 440, projRadius: 4 },
  braxMech:        { name: 'Brax Tolle in "Dad\'s Credit Card" Mk II', hp: 20000, noVital: true, speed: 2.2 * M, damage: 14, radius: 30, xp: 0, credits: 0, level: 66, color: 0x8080a0, behaviour: 'charger', boss: true, armour: 30 },
  pharaoh:         { name: 'Pharaoh Ankhet', hp: 30000, noVital: true, speed: 1.4 * M, damage: 16, radius: 34, xp: 0, credits: 0, level: 75, color: 0xe0c060, behaviour: 'summoner', boss: true, armour: 20, summons: 'mummy', summonCount: 3 },
  crystalGuardian: { name: 'Crystal Guardian', hp: 1300, speed: 2.0 * M, damage: 8, radius: 15, xp: 5, credits: 18000, level: 70, color: 0x80e0e0, behaviour: 'charger', armour: 30 },
  phantom:         { name: 'Vault Phantom', hp: 550, speed: 4.0 * M, damage: 6, radius: 12, xp: 3, credits: 10000, level: 70, color: 0x80c0ff, behaviour: 'stealth' },
  hollowArmour:    { name: 'Hollow Armoury', hp: 800, speed: 1.6 * M, damage: 5, radius: 14, xp: 4, credits: 14000, level: 70, color: 0xa040c0, behaviour: 'ranged', fireRate: 0.6, projSpeed: 280, projRadius: 12, slows: true },
  echo:            { name: 'Echo of Jin', hp: 30000, noVital: true, speed: 3.6 * M, damage: 4, radius: 13, xp: 0, credits: 0, level: 80, color: 0x80c0ff, behaviour: 'ranged', boss: true, fireRate: 1.1, projSpeed: 360, projRadius: 6 },
  enforcer:        { name: 'Association Enforcer', hp: 900, speed: 2.4 * M, damage: 5, radius: 13, xp: 4, credits: 15000, level: 75, color: 0x6080c0, behaviour: 'ranged', fireRate: 0.8, projSpeed: 400, projRadius: 6 },
  drone:           { name: 'Armory Drone', hp: 350, speed: 4.6 * M, damage: 5, radius: 10, xp: 2, credits: 6000, level: 72, color: 0xff80ff, behaviour: 'chase' },
  armoryGolem:     { name: 'Armory Golem', hp: 2600, speed: 1.8 * M, damage: 12, radius: 18, xp: 8, credits: 30000, level: 78, color: 0x707080, behaviour: 'chase', armour: 60 },
  titan:           { name: 'The Armory Titan', hp: 25000, noVital: true, speed: 2.0 * M, damage: 18, radius: 40, xp: 0, credits: 0, level: 85, color: 0x505060, behaviour: 'charger', boss: true, armour: 80 },
  malvane:         { name: 'Director Malvane', hp: 35000, noVital: true, speed: 2.6 * M, damage: 12, radius: 16, xp: 0, credits: 0, level: 90, color: 0xd0d0f0, behaviour: 'ranged', boss: true, fireRate: 1.8, projSpeed: 420, projRadius: 12, slows: true },
  // Book Three, at 1x (same scaling as Book Two).
  riftImp:         { name: 'Rift Imp', hp: 380, speed: 3.4 * M, damage: 4, radius: 11, xp: 2, credits: 20000, level: 90, color: 0xe04040, behaviour: 'chase' },
  hellwing:        { name: 'Hellwing', hp: 900, speed: 3.2 * M, damage: 7, radius: 14, xp: 4, credits: 40000, level: 92, color: 0x904040, behaviour: 'charger' },
  riftFiend:       { name: 'Brimstone Fiend', hp: 700, speed: 1.8 * M, damage: 4, radius: 13, xp: 3, credits: 30000, level: 92, color: 0xff8040, behaviour: 'ranged', fireRate: 0.7, projSpeed: 320, projRadius: 10 },
  riftHerald:      { name: 'The Rift Herald', hp: 18000, noVital: true, speed: 2.6 * M, damage: 4, radius: 16, xp: 0, credits: 0, level: 95, color: 0xff6060, behaviour: 'ranged', boss: true, fireRate: 1.1, projSpeed: 360, projRadius: 12 },
  riftTyrant:      { name: 'The Rift Tyrant', hp: 26000, noVital: true, speed: 2.0 * M, damage: 9, radius: 34, xp: 0, credits: 0, level: 99, color: 0xa02020, behaviour: 'summoner', boss: true, armour: 40, summons: 'riftImp', summonCount: 4 },
  glitch:          { name: 'Glitch', hp: 450, speed: 2.8 * M, damage: 5, radius: 12, xp: 2, credits: 22000, level: 95, color: 0x60ff60, behaviour: 'chase' },
  bug:             { name: 'Bug (literal)', hp: 260, speed: 4.4 * M, damage: 3, radius: 10, xp: 1, credits: 12000, level: 95, color: 0xffe060, behaviour: 'chase' },
  lagSpike:        { name: 'Lag Spike', hp: 800, speed: 1.4 * M, damage: 3, radius: 13, xp: 4, credits: 36000, level: 96, color: 0xc060ff, behaviour: 'ranged', fireRate: 0.6, projSpeed: 260, projRadius: 12, slows: true },
  qaTester:        { name: 'QA Tester #4', hp: 20000, noVital: true, speed: 2.2 * M, damage: 6, radius: 15, xp: 0, credits: 0, level: 98, color: 0x8080ff, behaviour: 'summoner', boss: true, summons: 'bug', summonCount: 4 },
  patchDaemon:     { name: 'The Patch Daemon', hp: 28000, noVital: true, speed: 2.4 * M, damage: 9, radius: 30, xp: 0, credits: 0, level: 105, color: 0xff40ff, behaviour: 'charger', boss: true, armour: 60 },
  moderator:       { name: 'Seraph Moderator', hp: 900, speed: 2.2 * M, damage: 4, radius: 13, xp: 4, credits: 45000, level: 110, color: 0xffffe0, behaviour: 'ranged', fireRate: 0.8, projSpeed: 380, projRadius: 8 },
  cherub:          { name: 'Cherub', hp: 320, speed: 4.2 * M, damage: 4, radius: 10, xp: 2, credits: 18000, level: 108, color: 0xffd0d0, behaviour: 'chase' },
  daeva:           { name: 'Daeva Guard', hp: 2400, speed: 2.0 * M, damage: 10, radius: 16, xp: 8, credits: 80000, level: 112, color: 0xffe080, behaviour: 'chase', armour: 80 },
  ophan:           { name: 'Ophan, the Firewall', hp: 22000, noVital: true, speed: 1.6 * M, damage: 7, radius: 30, xp: 0, credits: 0, level: 115, color: 0xfff0a0, behaviour: 'summoner', boss: true, armour: 50, summons: 'cherub', summonCount: 4 },
  admin:           { name: 'The Administrator', hp: 34000, noVital: true, speed: 2.8 * M, damage: 10, radius: 18, xp: 0, credits: 0, level: 120, color: 0xffffff, behaviour: 'ranged', boss: true, fireRate: 1.4, projSpeed: 380, projRadius: 12, slows: true },
  uncle:           { name: 'Uncle Harlow', hp: 999999, speed: 2.0 * M, damage: 0, radius: 16, xp: 0, credits: 0, level: 40, color: 0x2a6a9a, behaviour: 'coward' },
};

export const BOSS = {
  vitalOnTime: 1.6,    // s a vital spot stays visible
  vitalOffTime: 2.2,
  vitalRadius: 10,
  chargeWindup: 0.8,
  chargeSpeedMult: 3.2,
  chargeTime: 0.7,
  chargeCooldown: 3.5,
  summonEvery: 4,
  summonCount: 5,
};

export const STEALTH = {
  revealAlpha: 1,
  hiddenAlpha: 0.06,
  dashEvery: 2.4,
  dashSpeedMult: 3,
};

export const POISON = { dps: 6, time: 3 };
export const SLOW = { mult: 0.5, time: 1.2 };

export const PAYDAY = { haul: 50000, lowball: 3000, wallet: 40000 };
export const EXAM_PRIZE = 100000;
export const EXAM_RIVAL_SCORES = { brax: 35600, jiao: 32400, celeste: 9800 };

/** Touch controls, in screen px of the 1280x720 game. */
export const TOUCH = {
  radius: 80,         // stick travel
  deadZone: 14,
  aimDeadZoneMag: 0.2, // aim stick held but barely moved = auto-aim at the nearest enemy
  aimDistance: 300,   // world px ahead of the player when aiming by stick
  dashButton: { x: 1130, y: 600, r: 56 },
  swapButton: { x: 1200, y: 470, r: 44 },
  fontScale: 1.5,     // small text grows on touch screens
  cameraZoom: 1.5,    // closer than desktop so 32 px sprites read on a phone
};

/** The cheat wheel overlay (doughnut). */
export const WHEEL = { inner: 74, outer: 222, labelSize: 17, spinMs: 1700, settleMs: 500, readLockMs: 500 };

/** In-act cutscenes: letterbox height (px), chapter card time, typewriter speed, auto-advance holds. */
export const CINE = { bar: 64, cardMs: 2800, charsPerSec: 45, minHold: 2.6, holdPerChar: 0.045 };
/** Breather after a plot beat inside an act (s). */
export const BEAT_PAUSE = 2.5;

/** Bonus exam: the Association Limiter caps Damage Amplification at this multiplier. NEW 2026-12-06. */
export const EXAM_DAMAGE_CAP = 2;

/**
 * VR story edition (/vr), NEW 2026-12-09. Distances in metres, times in seconds.
 * Deliberately slow: few enemies at a time, slow walkers, no death (a hit only knocks them back).
 */
export const VR = {
  eyeHeight: 1.6,          // desktop/phone camera height; headsets use their own
  charsPerSec: 32,         // narration typewriter
  minRead: 1.2,            // a page cannot be skipped before this
  fade: 0.9,               // fade out/in between stations and scenes
  chapterHold: 4.5,        // chapter title card
  panelDistance: 2.0,      // narration panel, toward the speaker
  panelDrop: 0.55,         // below eye level, so the speaker's face stays visible
  panelTilt: -0.27,        // tilted up toward the eyes (rad)
  choiceRaise: 0.25,       // choice panels sit higher so four buttons stay in view
  noteCone: 6,             // degrees: how close a pointer must be to a gold detail light
  afterFightLock: 1.0,     // seconds of ignored trigger after a fight, so spare shots don't skip a line
  fightOutro: 1.8,         // pause between the last kill and the next line
  tipLife: 10,             // a detail card stays up this long
  cardFadeIn: 1.2, cardFadeOut: 0.8,
  wheelTurns: 2, wheelSpin: 6, wheelSettle: 1.6,
  trialSpawn: { spawnMin: 6, spawnMax: 12, spawnArc: 1.2, maxAlive: 3, spawnGap: 0.7 },
  hitFlash: 0.3,           // red edge flash when struck (s), opacity capped at 0.2
  seatedLift: 0.45,        // seated mode raises the floor this much
  fireCooldown: 0.22,      // infinite ammo, but a calm trigger (hold to keep firing)
  shotDamage: 1,
  vitalMult: 3,            // boss "shoot here" stickers
  barrelRadius: 4,         // red barrels in the factory
  barrelDamage: 6,
  spawnMin: 13,            // enemies appear this far away...
  spawnMax: 19,
  spawnArc: 1.1,           // ...within this many radians either side of the way the player faces
  reach: 1.7,              // an enemy this close strikes, then is knocked back
  reachPerScale: 1.1,      // big foes stop further out (queen ~3.7 m, guardian ~3.9 m)
  knockback: 7,
  maxAlive: 4,             // the rest of a wave waits its turn
  spawnGap: 1.6,           // seconds between arrivals
  snapTurn: Math.PI / 6,   // thumbstick snap turn
  trialTargets: 8,         // Trial One, slow edition
  trialTime: 75,
};

/** VR enemy kinds: shots to kill (x shotDamage), walk speed m/s, body scale. */
export const VR_FOES = {
  goblin: { hp: 2, speed: 0.9, scale: 0.8 },
  goblinCommander: { hp: 16, speed: 0.45, scale: 1.7 },
  spider: { hp: 2, speed: 1.0, scale: 0.7 },
  general: { hp: 18, speed: 0.4, scale: 2.0 },
  twin: { hp: 5, speed: 1.2, scale: 1.0 },
  queen: { hp: 30, speed: 0.3, scale: 2.8 },
  thug: { hp: 3, speed: 0.8, scale: 1.0 },
  tiger: { hp: 14, speed: 0.5, scale: 1.4 },
  ghostHand: { hp: 10, speed: 0.6, scale: 1.05 },
  clone: { hp: 1, speed: 0.6, scale: 1.05 },
  bloodRaven: { hp: 12, speed: 0.7, scale: 1.05 },
  boneBeast: { hp: 2, speed: 1.1, scale: 0.9 },
  target: { hp: 1, speed: 0, scale: 0.6 },
  guardian: { hp: 36, speed: 0.35, scale: 3.0 },
  elite: { hp: 3, speed: 0.8, scale: 1.0 },
  crow: { hp: 4, speed: 0.9, scale: 1.0 },
  bodyguard: { hp: 6, speed: 0.6, scale: 1.2 },
  warden: { hp: 40, speed: 0.35, scale: 1.6 },
} as const;
export type VrFoe = keyof typeof VR_FOES;

/**
 * Audio (NEW 2026-12-10), shared by the action game and /vr. Gains are 0-1, times in seconds.
 * Music is a procedural beatbox loop per mood; voices use the browser's speech synthesis.
 */
export const AUDIO = {
  master: 0.8,
  music: 0.42,             // music bus
  sfx: 0.7,                // effects bus
  duck: 0.4,               // music drops to this fraction while someone speaks
  duckTime: 0.12,          // ramp time constant for ducking
  limitThreshold: -3,      // dB, master limiter (high, so its automatic make-up gain stays small)
  lookahead: 0.2,          // the beat scheduler books notes this far ahead
  lateSkip: 0.02,          // a step this late (main-thread hitch) is dropped, not crammed
  tick: 0.025,             // ...and wakes this often
  shotGap: 0.05,           // at most one gunshot sound per this many seconds (shotguns fire 6 pellets in one shot)
  hitGap: 0.035,           // same for enemy-hit ticks
  voiceBus: 0.95,          // recorded lines and blips (recordings are normalised to -17 LUFS)
  voiceRate: 1.02,         // base speech rate, multiplied by each speaker's own
  voiceVolume: 1,
  thoughtVolume: 0.75,     // Jin's thoughts, in (parentheses)
  lineHoldMax: 14,         // a spoken cutscene or caption line never holds the story longer than this
  lineHoldPad: 0.35,       // after speech ends, wait this long before auto-advancing
  captionQueueHold: 2,     // in-fight captions with more queued behind them hold at most this long past their time
  clipWait: 1.5,           // a recorded line that has not loaded after this many seconds is spoken by the browser instead
  clipCacheSeconds: 120,   // decoded recorded lines kept in memory (about 5.8 MB of audio at 48 kHz)
  clipBytesMax: 40,        // downloaded but not yet played recordings kept
};
