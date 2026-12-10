// Beatbox loops, one per mood. 16 steps per bar (sixteenth notes). Patterns are content; tempo and
// gains live here too because they shape the song, not the game balance.
// Drum lanes: x = hit, o = soft hit (ghost), . = rest.   Bass: semitones above the mood's root, '.' rests, '-' holds.

export type Mood = 'title' | 'story' | 'fight' | 'boss' | 'shop' | 'end' | 'silent';

export interface Groove {
  bpm: number;
  swing: number;            // 0-0.5: how late the off sixteenths land, as a fraction of a step
  root: number;             // bass root, Hz
  gain: number;             // whole-groove level on the music bus
  bars: {
    kick: string; snare: string; hat: string; open: string; click: string;
    bass: (number | '.' | '-')[];
    lead?: (number | '.' | '-')[];
  }[];
}

const B = (s: string): (number | '.' | '-')[] => s.split(' ').map((t) => (t === '.' || t === '-' ? t : Number(t)));

export const GROOVES: Record<Exclude<Mood, 'silent'>, Groove> = {
  // Boom-bap, mid tempo, a minor bass walk. Played on the title and the VR title.
  title: {
    bpm: 90, swing: 0.16, root: 55, gain: 0.9,
    bars: [
      { kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xo', open: '..............x.', click: '.......o........', bass: B('0 - - . . . 0 3 - - . . 5 - 3 .') },
      { kick: 'x.....x.x.......', snare: '....x.......x..o', hat: 'x.x.x.x.x.x.x.x.', open: '......x.........', click: '...o.......o....', bass: B('0 - - . . . 0 7 - - . . 5 - 3 -') },
    ],
  },
  // Story pages: barely there. A heartbeat kick, soft hats, a long bass note.
  story: {
    bpm: 76, swing: 0.1, root: 49, gain: 0.55,
    bars: [
      { kick: 'x.........x.....', snare: '........o.......', hat: '..o...o...o...o.', open: '................', click: '................', bass: B('0 - - - - - - - . . . . . . . .') },
      { kick: 'x.........x.....', snare: '........o.......', hat: '..o...o...o...o.', open: '................', click: '..............o.', bass: B('-3 - - - - - - - . . . . 2 - - .') },
    ],
  },
  // Combat: driving, busy hats, a pumping bass.
  fight: {
    bpm: 112, swing: 0.06, root: 55, gain: 1,
    bars: [
      { kick: 'x..x..x...x..x..', snare: '....x.......x...', hat: 'xoxoxoxoxoxoxoxo', open: '...........x....', click: '..o.......o.....', bass: B('0 . 0 . 12 . 0 . 3 . 3 . 5 . 7 .') },
      { kick: 'x..x..x...x.x...', snare: '....x.......x.xo', hat: 'xoxoxoxoxoxoxoxo', open: '...x............', click: '..o.......o..o..', bass: B('0 . 0 . 12 . 0 . 7 . 5 . 3 . 2 .') },
    ],
  },
  // Bosses: faster, double kicks, a snare roll into every second bar, bass an octave lower.
  boss: {
    bpm: 128, swing: 0, root: 41, gain: 1,
    bars: [
      { kick: 'x.x...x.x.x...x.', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', open: '......x.......x.', click: '...o...o...o...o', bass: B('0 0 . 0 . 0 1 . 0 0 . 0 . 3 1 .') },
      { kick: 'x.x...x.x.x.x...', snare: '....x.......xxxx', hat: 'x.xxx.xxx.xxx...', open: '..............x.', click: '...o...o...o....', bass: B('0 0 . 0 . 0 1 . 6 - 5 - 3 - 1 -') },
    ],
  },
  // The mall: light, bouncy, major.
  shop: {
    bpm: 98, swing: 0.22, root: 65, gain: 0.75,
    bars: [
      { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.', open: '................', click: '......o.......o.', bass: B('0 . 4 . 7 . 4 . 5 . 9 . 7 . 4 .'), lead: B('. . . . 24 . 28 . . . . . 26 . 24 .') },
      { kick: 'x.......x.x.....', snare: '....x.......x..o', hat: 'x.o.x.o.x.o.x.o.', open: '..............x.', click: '......o.........', bass: B('5 . 9 . 12 . 9 . 7 . 11 . 7 . 4 .') },
    ],
  },
  // Endings: slow and warm, a little melody on top.
  end: {
    bpm: 80, swing: 0.2, root: 49, gain: 0.8,
    bars: [
      { kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', open: '................', click: '................', bass: B('0 - - . 7 - - . 5 - - . 3 - - .'), lead: B('19 - . . 17 - . . 15 - . . 14 - - -') },
      { kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', open: '..............x.', click: '................', bass: B('-4 - - . 3 - - . 2 - - . -2 - - .'), lead: B('15 - . . 14 - . . 12 - - - - - - -') },
    ],
  },
};
