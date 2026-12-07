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
  | 'celeste' | 'examiner';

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
