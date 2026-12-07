// All story text. Speakers: JIN is the deadpan inner voice.
export interface StoryChoice { label: string; flag: string }
export interface StoryPage { who?: string; text: string; choices?: StoryChoice[]; bg?: number }

export const INTRO: StoryPage[] = [
  { who: 'Uncle Harlow', text: '*puffs cigar* An F-rank Gunslinger. Ten years we fed you, Jin. This family is not a charity.', bg: 0x1a1420 },
  { who: 'Aunt Vera', text: 'Our Celeste awakened S-rank. You awakened... trash. Here is 2,000. Be gone before sunrise.' },
  { who: 'Celeste', text: '*sweetly* Don\'t be sad, Jin. Someone has to clean the sewers!' },
  { who: 'Jin', text: '(My parents died saving his life. I get a coupon for the door. Fair trade.)' },
  { who: 'Jin', text: '(I leave the money on the floor. Pride is the only thing I own that isn\'t on sale.)' },
  { who: 'SYSTEM', text: 'DING! Emotional rock bottom detected. Cheat System online. Say "draw" to spin the wheel.' },
  { who: 'Jin', text: '...Draw?' },
];

export const ACT1_INTRO: StoryPage[] = [
  { who: 'Jin', text: '(Bank balance: 325 credits. Ad: "Goblin Sewer Cleaners. 5,000 guaranteed." Guaranteed is doing a lot of work.)', bg: 0x10180c },
  { who: 'Foreman Skeeve', text: 'Another rookie? Here. A shotgun. Five shells. Don\'t waste them, they cost more than you.' },
  { who: 'Jin', text: '(Five shells. Infinite Magazine. I think the maths just changed.)' },
];

/** Skeeve counts the bodies Jin actually left. */
export const PAYDAY = (kills: number): StoryPage[] => [
  { who: 'Foreman Skeeve', text: `${kills} corpses? Heh. Company rate is... 3,000 credits. Take it or leave it, trash.`, bg: 0x10180c },
  { who: 'Jin', text: '(The haul is worth 50,000. He is very confident for a man with two hands.)' },
  {
    who: 'Jin', text: '(Options.)',
    choices: [
      { label: 'Take the 3,000 like a good rookie', flag: 'tookLowball' },
      { label: 'Accidental discharge (shoot his hand, take his wallet)', flag: 'shotSkeeve' },
    ],
  },
];

export const PAYDAY_LOWBALL: StoryPage[] = [
  { who: 'Foreman Skeeve', text: 'Smart boy. Now scram.' },
  { who: 'Jin', text: '(Somewhere, a sad trombone plays. I file it under "later".)' },
];

export const PAYDAY_SHOT: StoryPage[] = [
  { who: 'Foreman Skeeve', text: 'AAAGH! MY HAND! You can\'t just--' },
  { who: 'Jin', text: 'Awakened. Accidental discharge. Ask the police. (40,000 in the wallet. Plus the haul. Thanks.)' },
];

export const ACT2_INTRO: StoryPage[] = [
  { who: 'Announcer', text: 'Welcome to the Newcomer Exam! Today\'s dungeon: the Mutant Spider Nest. Survive. Score. Impress the universities!', bg: 0x180c1c },
  { who: 'Celeste', text: '*tears up for the cameras* Jin, I saved you a pity spot on my team... you can carry our bags!' },
  { who: 'Jin', text: 'You told your mum to throw me out with 2,000 credits. The whole arena can hear me, by the way.' },
  { who: 'Crowd', text: '...the Harlows did WHAT?' },
  { who: 'Brax Tolle', text: 'Heh. Ten credits says the F-rank lasts five minutes.' },
  { who: 'Jin', text: '(I raise one finger. Not the index one. Wait and see.)' },
];

export const ACT2_OUTRO: StoryPage[] = [
  { who: 'Announcer', text: 'FINAL LEADERBOARD! 1st: Jin Rowe (individual). 2nd: Tolle family squad, 35,600. 3rd: Jiao family squad, 32,400. Celeste Harlow: not in the top 10.', bg: 0x180c1c },
  { who: 'Longdu Recruiter', text: 'Super S-tier resources! Personal tutoring from our principal!' },
  { who: 'War God Recruiter', text: 'One million credits, custom armour and a mansion downtown!' },
  { who: 'Military Recruiter', text: 'The rank of Colonel on graduation!' },
  { who: 'Jin', text: 'No thanks. I\'m going solo into the Wilderness.' },
  { who: 'All recruiters', text: '...he\'s insane. Next!' },
  { who: 'Jin', text: '(Exam prize: 100,000 credits. Shopping time.)' },
];

export const ACT3_INTRO: StoryPage[] = [
  { who: 'Uncle Harlow', text: 'He has a treasure. I know it. Hire the Night Crows. Alive. Make him talk.', bg: 0x1a1410 },
  { who: 'Iron Tiger', text: 'That brat shot off Skeeve\'s hand. Fifteen boys. Bring bats. And guns. Mostly guns.' },
  { who: 'Jin', text: '(Two ambushes, one factory. Efficient. I respect a scheduling win.)' },
];

export const ACT3_OUTRO: StoryPage[] = [
  { who: 'Grave Warden', text: 'Blood Raven failed. *crushes the little bird* Post a Blood Kill Order. Twenty million. Say he carries an ancient treasure.', bg: 0x0c0c14 },
  { who: 'Jin', text: '(Ghost Hand left me a card with 5 million on it. I\'d send a thank-you note, but.)' },
  { who: 'Jin', text: '(Next stop: the Bone Storm. Survival rate: zero. Nowhere to go but up.)' },
];

export const ACT4_OUTRO: StoryPage[] = [
  { who: 'Night Crow Spy', text: 'Boss... he walked into the storm. Nobody comes out. Reporting him dead.', bg: 0x201010 },
  { who: 'Jin', text: '(The eye of the storm is quiet. There\'s a 15-metre temple here. Of course there is.)' },
  { who: 'Monument', text: 'SEEKER. THREE TRIALS FOR THE INHERITANCE OF THE ANCIENT SPIRIT GUNNER. FAIL, AND DIE.' },
  { who: 'Jin', text: '(Standard terms and conditions.)' },
];

export const TRIAL3_QUESTION = 'WHAT IS THE ULTIMATE ESSENCE OF THE GUN?';
export const TRIAL3_ANSWERS = [
  'Ammunition, obviously',
  'The will of the one who holds it',
  'Looking cool',
  'A good warranty',
];
export const TRIAL3_CORRECT = 1;
export const TRIAL3_WRONG = [
  'The monument sighs. "We will pretend you did not say that." Try again.',
  '',
  'The monument sighs. "That is a coat, not a gun." Try again.',
  'The monument sighs for 3,000 years. Try again.',
];

export const FINALE_INTRO: StoryPage[] = [
  { who: 'Uncle Harlow', text: 'There he is! Elites, KILL HIM and take the treasure!', bg: 0x0c0c14 },
  { who: 'Grave Warden', text: 'Hold. Jin Rowe. Join the Night Crows. You will be my vice leader.' },
  { who: 'Jin', text: 'If you can beat me, I\'ll consider joining. Not as vice leader. As the leader.' },
];

export const ENDING: StoryPage[] = [
  { who: 'Uncle Harlow', text: '*hiding behind nobody* W-wait, Jin! Family! We are family!', bg: 0x101018 },
  { who: 'Jin', text: '(He hid behind people ten years ago, too. Now he is out of people.)' },
  { who: 'Association', text: 'Mr. Harlow. The Association would like a word. Several, actually. Under oath.' },
  { who: 'Jin', text: '(Inheritance: claimed. Night Crows: under new management. Ruins map: still in my pocket.)' },
  { who: 'Jin', text: '(Officially, I\'m still F-rank. I\'ll let them keep the paperwork.)' },
];

// Bonus chapter (NEW 2026-12-06): the Association's S-rank Exam, unlocked after the ending.
export const SEXAM_INTRO: StoryPage[] = [
  { who: 'Association', text: 'Mr. Rowe. After the Harlow hearing, the Association would like to... re-evaluate your rank.', bg: 0x14161c },
  { who: 'Jin', text: '(They want to know why an F-rank ended a family, a gang and the Night Crows in one week. Fair question.)' },
  { who: 'Celeste', text: '*arrives with a lawyer* I am entering the exam too. If I beat him, the house is ours again!' },
  { who: 'Jin', text: '(The house is evidence. Nobody has told her. I am not going to be the one.)' },
];

export const SEXAM_OUTRO: StoryPage[] = [
  { who: 'Association', text: 'Result: PASS. Rank on file: F. Rank in pencil: S. Please do not ask us to explain.', bg: 0x14161c },
  { who: 'Celeste', text: '...Can I at least have my room back?' },
  { who: 'Jin', text: '(It is a nice room. It has a door. I will think about it. Kidding. It is evidence.)' },
  { who: 'Jin', text: '(Officially, I am still F-rank. The paperwork and I have reached an understanding.)' },
];
