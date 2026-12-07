// Arena layouts per act, in px. Rects are [x, y, w, h].
export type Rect = [number, number, number, number];

export interface Arena {
  name: string;
  w: number;
  h: number;
  floor: number;
  wall: number;
  walls: Rect[];
  pools: Rect[];      // sewage: cools the Rusty Pump
  barrels: [number, number][];
  start: [number, number];
}

export const ARENAS: Record<number, Arena> = {
  1: {
    name: 'West City Goblin Sewer', w: 2000, h: 1200, floor: 0x1c2418, wall: 0x3a3f34,
    walls: [[400, 250, 60, 260], [400, 700, 60, 260], [940, 380, 120, 120], [940, 700, 120, 120], [1540, 250, 60, 260], [1540, 700, 60, 260]],
    pools: [[0, 560, 2000, 80], [700, 150, 120, 900], [1200, 150, 120, 900]],
    barrels: [],
    start: [200, 600],
  },
  2: {
    name: 'Mutant Spider Nest', w: 2400, h: 1400, floor: 0x1e1226, wall: 0x4a3a52,
    walls: [[500, 300, 100, 100], [500, 1000, 100, 100], [900, 600, 140, 200], [1300, 250, 100, 300], [1300, 850, 100, 300], [1800, 400, 160, 120], [1800, 880, 160, 120], [2050, 640, 120, 120]],
    pools: [],
    barrels: [],
    start: [200, 700],
  },
  3: {
    name: 'Buffer Zone Factory', w: 2400, h: 1400, floor: 0x24221e, wall: 0x6a4a2a,
    walls: [[450, 250, 220, 70], [450, 1080, 220, 70], [900, 500, 70, 400], [1250, 200, 240, 70], [1250, 1130, 240, 70], [1600, 520, 220, 70], [1600, 810, 220, 70], [2000, 300, 70, 300], [2000, 800, 70, 300]],
    pools: [],
    barrels: [[700, 600], [700, 800], [1100, 350], [1100, 1050], [1500, 700], [1850, 700], [1900, 250], [1900, 1150]],
    start: [200, 700],
  },
  4: {
    name: 'The Bone Storm', w: 2400, h: 1600, floor: 0x2a1410, wall: 0x5a3020,
    walls: [],
    pools: [],
    barrels: [],
    start: [1200, 800],
  },
  5: {
    name: 'Temple of the Gun', w: 2000, h: 1300, floor: 0x16161e, wall: 0x3a3a48,
    walls: [[400, 250, 80, 80], [400, 970, 80, 80], [800, 250, 80, 80], [800, 970, 80, 80], [1200, 250, 80, 80], [1200, 970, 80, 80], [1600, 250, 80, 80], [1600, 970, 80, 80]],
    pools: [],
    barrels: [],
    start: [300, 650],
  },
  6: {
    name: 'Association Exam Hall', w: 2200, h: 1300, floor: 0x1a1c22, wall: 0x4a4a58,
    walls: [[500, 280, 90, 90], [500, 930, 90, 90], [1050, 200, 100, 220], [1050, 880, 100, 220], [1600, 280, 90, 90], [1600, 930, 90, 90]],
    pools: [],
    barrels: [],
    start: [300, 650],
  },
  // Book Two (NEW 2026-12-07).
  7: {
    name: 'The Sunken Ruins', w: 2400, h: 1400, floor: 0x2a2214, wall: 0x6a5430,
    walls: [[420, 260, 120, 120], [420, 1020, 120, 120], [860, 560, 80, 280], [1300, 220, 200, 90], [1300, 1090, 200, 90], [1700, 560, 80, 280], [2050, 300, 110, 110], [2050, 990, 110, 110]],
    pools: [],
    barrels: [],
    start: [220, 700],
  },
  8: {
    name: 'The Vault of Echoes', w: 2200, h: 1400, floor: 0x10202a, wall: 0x30a0b0,
    walls: [[450, 300, 90, 90], [450, 1010, 90, 90], [900, 300, 90, 300], [900, 800, 90, 300], [1350, 300, 90, 90], [1350, 1010, 90, 90], [1750, 520, 90, 360]],
    pools: [],
    barrels: [],
    start: [220, 700],
  },
  9: {
    name: 'The First Armory', w: 2400, h: 1500, floor: 0x24242a, wall: 0x9a9aa8,
    walls: [[500, 300, 100, 100], [500, 1100, 100, 100], [1000, 250, 100, 300], [1000, 950, 100, 300], [1500, 300, 100, 100], [1500, 1100, 100, 100], [1900, 650, 120, 200]],
    pools: [],
    barrels: [],
    start: [240, 750],
  },
};
