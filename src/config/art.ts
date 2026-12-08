// Which atlas frame draws what. Atlas 'art' = public/assets/art.png (CC0, see public/assets/CREDITS.txt).
import type { EnemyKind, WeaponId } from './balance';

export const ATLAS = 'art';

/** Enemy sprite frame and on-screen scale (sprites are 32x32). */
export const ENEMY_ART: Record<EnemyKind, { frame: string; scale: number }> = {
  goblin: { frame: 'chars/goblin', scale: 1 },
  goblinWarrior: { frame: 'chars/goblinWarrior', scale: 1.25 },
  goblinCommander: { frame: 'chars/goblinCommander', scale: 2.25 },
  worker: { frame: 'chars/worker', scale: 1 },
  spinner: { frame: 'chars/spinner', scale: 1 },
  poison: { frame: 'chars/poison', scale: 1 },
  general: { frame: 'chars/general', scale: 2.75 },
  twin: { frame: 'chars/twin', scale: 1.25 },
  queen: { frame: 'chars/queen_alt', scale: 3.5 },
  spiderling: { frame: 'chars/spiderling', scale: 1 },
  thug: { frame: 'chars/thug', scale: 1.25 },
  tiger: { frame: 'chars/tiger', scale: 2 },
  ghostHand: { frame: 'chars/ghostHand', scale: 1.25 },
  clone: { frame: 'chars/ghostHand', scale: 1.25 },
  bloodRaven: { frame: 'chars/bloodRaven', scale: 1.25 },
  boneBeast: { frame: 'chars/boneBeast', scale: 1.25 },
  target: { frame: 'chars/target', scale: 1.25 },
  guardian: { frame: 'chars/guardian', scale: 3.75 },
  elite: { frame: 'chars/elite', scale: 1.25 },
  crow: { frame: 'chars/crow', scale: 1.25 },
  warden: { frame: 'chars/warden', scale: 2 },
  bodyguard: { frame: 'chars/bodyguard', scale: 1.5 },
  uncle: { frame: 'chars/uncle', scale: 1.25 },
  celeste: { frame: 'chars/elite', scale: 1.6 },
  examiner: { frame: 'chars/guardian_alt', scale: 2.6 },
  mummy: { frame: 'chars/mummy', scale: 1.25 },
  mummyPriest: { frame: 'chars/mummyPriest', scale: 1.25 },
  tombGuardian: { frame: 'chars/tombGuardian', scale: 1.5 },
  merc: { frame: 'chars/merc', scale: 1.25 },
  braxMech: { frame: 'chars/braxMech', scale: 2.4 },
  pharaoh: { frame: 'chars/pharaoh', scale: 2.8 },
  crystalGuardian: { frame: 'chars/crystalGuardian', scale: 1.5 },
  phantom: { frame: 'chars/phantom', scale: 1.25 },
  hollowArmour: { frame: 'chars/hollowArmour', scale: 1.4 },
  echo: { frame: 'chars/hero', scale: 1.4 },
  enforcer: { frame: 'chars/enforcer', scale: 1.25 },
  drone: { frame: 'chars/drone', scale: 1 },
  armoryGolem: { frame: 'chars/armoryGolem', scale: 1.8 },
  titan: { frame: 'chars/titan', scale: 3.2 },
  malvane: { frame: 'chars/malvane', scale: 1.6 },
  riftImp: { frame: 'chars/riftImp', scale: 1.1 },
  hellwing: { frame: 'chars/hellwing', scale: 1.5 },
  riftFiend: { frame: 'chars/riftFiend', scale: 1.4 },
  riftHerald: { frame: 'chars/riftHerald', scale: 1.8 },
  riftTyrant: { frame: 'chars/riftTyrant', scale: 3 },
  glitch: { frame: 'chars/glitch', scale: 1.25 },
  bug: { frame: 'chars/bug', scale: 1 },
  lagSpike: { frame: 'chars/lagSpike', scale: 1.4 },
  qaTester: { frame: 'chars/qaTester', scale: 1.8 },
  patchDaemon: { frame: 'chars/patchDaemon', scale: 2.8 },
  moderator: { frame: 'chars/moderator', scale: 1.3 },
  cherub: { frame: 'chars/cherub', scale: 1.1 },
  daeva: { frame: 'chars/daeva', scale: 1.6 },
  ophan: { frame: 'chars/ophan', scale: 2.8 },
  admin: { frame: 'chars/admin', scale: 2 },
};

export const HERO_FRAME = 'chars/hero';
export const HERO_SCALE = 1.25;

/** Gun sprites (24x24, facing right). */
export const GUN_ART: Record<WeaponId, string> = {
  pump: 'ui/gun_or_crosshair_0003',
  storm: 'ui/gun_or_crosshair_0004',
  nova: 'ui/gun_or_crosshair_0000',
  longwind: 'ui/gun_or_crosshair_0007',
  silver: 'ui/gun_or_crosshair_0001',
};

/** Portraits for dialogue, by speaker name. */
export const PORTRAIT: Record<string, string> = {
  Jin: 'chars/hero',
  'Uncle Harlow': 'chars/uncle',
  'Aunt Vera': 'chars/elite_alt',
  Celeste: 'chars/elite',
  'Foreman Skeeve': 'chars/thug',
  'Old Wang': 'chars/hero_alt',
  'Brax Tolle': 'chars/bodyguard_alt',
  'Chen Hao': 'chars/hero_alt',
  'Iron Tiger': 'chars/tiger',
  'Ghost Hand': 'chars/ghostHand',
  'Blood Raven': 'chars/bloodRaven',
  'Grave Warden': 'chars/warden',
  'Night Crow Spy': 'chars/crow',
  'Goblin Commander': 'chars/goblinCommander',
  Monument: 'tiles/temple_statue',
  'Longdu Recruiter': 'chars/elite_alt',
  'War God Recruiter': 'chars/bodyguard_alt',
  'Military Recruiter': 'chars/bodyguard',
  Association: 'chars/bodyguard',
  Crowd: 'chars/thug',
  Announcer: 'chars/hero_alt',
  'Shadow Assassin': 'chars/twin',
  'Brax Tolle (radio)': 'chars/bodyguard_alt',
  'Examiner Vos': 'chars/guardian_alt',
  'Mall Clerk': 'chars/elite_alt',
  'Pharaoh Ankhet': 'chars/pharaoh',
  'Director Malvane': 'chars/malvane',
  'Director Malvane (radio)': 'chars/malvane',
  'Echo of Jin': 'chars/hero',
  'Tolle Mercenary': 'chars/merc',
  'Association Enforcer': 'chars/enforcer',
  'Celeste (radio)': 'chars/elite',
  'The Rift Herald': 'chars/riftHerald',
  'The Rift Tyrant': 'chars/riftTyrant',
  'QA Tester #4': 'chars/qaTester',
  'The Patch Daemon': 'chars/patchDaemon',
  'Ophan, the Firewall': 'chars/ophan',
  'The Administrator': 'chars/admin',
  'Examiner Vos (radio)': 'chars/guardian_alt',
};

export interface ArenaArt {
  floors: string[];
  walls: string[];
  pool?: string;
  props: string[];
  propCount: number;
}

export const ARENA_ART: Record<number, ArenaArt> = {
  1: { floors: ['tiles/sewer_floor1', 'tiles/sewer_floor2', 'tiles/sewer_floor3', 'tiles/sewer_floor4'], walls: ['tiles/sewer_wall_slime0', 'tiles/sewer_wall_slime1', 'tiles/sewer_wall0', 'tiles/sewer_wall1'], pool: 'tiles/sewer_sludge0', props: [], propCount: 0 },
  2: { floors: ['tiles/nest_floor0', 'tiles/nest_floor1', 'tiles/nest_floor2', 'tiles/nest_floor3'], walls: ['tiles/nest_wall0', 'tiles/nest_wall1', 'tiles/nest_wall2', 'tiles/nest_wall3'], props: ['tiles/nest_web_trap', 'fx/blood_green0'], propCount: 40 },
  3: { floors: ['tiles/factory_floor0', 'tiles/factory_floor1', 'tiles/factory_floor2', 'tiles/factory_floor3', 'tiles/factory_floor_mesh0'], walls: ['tiles/factory_container'], props: ['tiles/factory_crate', 'fx/blood_puddle'], propCount: 25 },
  4: { floors: ['tiles/storm_floor1', 'tiles/storm_floor2', 'tiles/storm_floor3', 'tiles/storm_floor4'], walls: ['tiles/storm_rock0'], props: ['tiles/storm_bones01', 'tiles/storm_bones02', 'tiles/storm_bones03', 'tiles/storm_bones04'], propCount: 120 },
  6: { floors: ['tiles/factory_floor0', 'tiles/factory_floor1', 'tiles/factory_floor2', 'tiles/factory_floor3'], walls: ['tiles/factory_wall0', 'tiles/factory_wall1'], props: ['tiles/temple_sigil', 'tiles/factory_crate'], propCount: 14 },
  7: { floors: ['tiles/ruins_floor0', 'tiles/ruins_floor1', 'tiles/ruins_floor2', 'tiles/ruins_floor3'], walls: ['tiles/ruins_wall0', 'tiles/ruins_wall1', 'tiles/ruins_wall2', 'tiles/ruins_wall3'], props: ['tiles/ruins_column', 'tiles/ruins_cat', 'tiles/ruins_tomb'], propCount: 22 },
  8: { floors: ['tiles/vault_floor0', 'tiles/vault_floor1', 'tiles/vault_floor2', 'tiles/vault_floor3'], walls: ['tiles/vault_wall0', 'tiles/vault_wall1', 'tiles/vault_wall2', 'tiles/vault_wall3'], props: ['tiles/vault_angel', 'tiles/vault_crystal'], propCount: 16 },
  9: { floors: ['tiles/armory_floor0', 'tiles/armory_floor1', 'tiles/armory_floor2', 'tiles/armory_floor3'], walls: ['tiles/armory_wall0', 'tiles/armory_wall1', 'tiles/armory_wall2', 'tiles/armory_wall3'], props: ['tiles/armory_statue', 'tiles/armory_archer'], propCount: 14 },
  10: { floors: ['tiles/rift_floor0', 'tiles/rift_floor1', 'tiles/rift_floor2', 'tiles/rift_floor3'], walls: ['tiles/rift_wall0', 'tiles/rift_wall1', 'tiles/rift_wall2', 'tiles/rift_wall3'], props: ['tiles/rift_idol', 'fx/blood_red0'], propCount: 16 },
  11: { floors: ['tiles/debug_floor0', 'tiles/debug_floor1', 'tiles/debug_floor2', 'tiles/debug_floor3'], walls: ['tiles/debug_wall0', 'tiles/debug_wall1', 'tiles/debug_wall2', 'tiles/debug_wall3'], props: ['tiles/debug_glitch'], propCount: 20 },
  12: { floors: ['tiles/heaven_floor0', 'tiles/heaven_floor1', 'tiles/heaven_floor2', 'tiles/heaven_floor3'], walls: ['tiles/heaven_wall0', 'tiles/heaven_wall1', 'tiles/heaven_wall2', 'tiles/heaven_wall3'], props: ['tiles/heaven_hero'], propCount: 10 },
  5: { floors: ['tiles/temple_floor0', 'tiles/temple_floor1', 'tiles/temple_floor2', 'tiles/temple_floor3'], walls: ['tiles/temple_wall0', 'tiles/temple_wall1', 'tiles/temple_wall2', 'tiles/temple_wall3'], props: ['tiles/temple_sigil', 'tiles/temple_pillar_broken', 'tiles/temple_statue_sword', 'tiles/temple_obelisk'], propCount: 18 },
};

export const PROJECTILE_ART: Partial<Record<EnemyKind, string>> = {
  spinner: 'fx/web_shot',
  queen: 'fx/poison_shot',
  elite: 'fx/magic_dart0',
  thug: 'fx/pellet',
  celeste: 'fx/magic_dart1',
  mummyPriest: 'fx/poison_shot',
  merc: 'fx/pellet',
  hollowArmour: 'fx/magic_dart0',
  echo: 'fx/pellet',
  enforcer: 'fx/pellet',
  malvane: 'fx/magic_dart1',
  riftFiend: 'fx/poison_shot',
  riftHerald: 'fx/magic_dart0',
  lagSpike: 'fx/magic_dart0',
  moderator: 'fx/magic_dart1',
  admin: 'fx/magic_dart1',
};
