// All story text. Speakers: JIN is the deadpan inner voice.
export interface StoryChoice { label: string; flag: string }
/** voice: the words spoken (and recorded) when the shown text has a live number in it. */
export interface StoryPage { who?: string; text: string; voice?: string; choices?: StoryChoice[]; bg?: number }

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
  { who: 'Foreman Skeeve', text: `${kills} corpses? Heh. Company rate is... 3,000 credits. Take it or leave it, trash.`, voice: 'That many corpses? Heh. Company rate is... 3,000 credits. Take it or leave it, trash.', bg: 0x10180c },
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

// ---------------------------------------------------------------- Book Two: the Ruins Map (NEW 2026-12-07)

export const BOOK2_MALL: StoryPage[] = [
  { who: 'Jin', text: '(Before the exam: the mall. The Hunting Grounds now come with a wave limit. Even grinding has paperwork.)', bg: 0x14161c },
];

export const BOOK2_INTRO: StoryPage[] = [
  { who: 'Jin', text: '(The S-rank form says "pencil". The ruins map in my pocket says "X". I trust the map more.)', bg: 0x18120a },
  { who: 'Association', text: 'Mr. Rowe. Director Malvane requests the map "for safekeeping". The Association keeps things very safe. Forever.' },
  { who: 'Jin', text: '(He asked nicely. That is how I know it is a trap.)' },
  { who: 'Brax Tolle', text: 'ROWE! My father\'s guild, Tolle Expedition Co., has a permit for those ruins. And a mech. A BIG mech.' },
  { who: 'Jin', text: '(He brought his dad\'s credit card to a gunfight. Again. The ruins it is.)' },
];

export const ACT7_OUTRO: StoryPage[] = [
  { who: 'Pharaoh Ankhet', text: '*crumbling* The Vault below... copies whoever enters. Even you, permitless one.', bg: 0x18120a },
  { who: 'Brax Tolle', text: '*on the radio* Dad cut my allowance. Because of YOU. I am... I am going to stand over here and sulk.' },
  { who: 'Jin', text: '(A vault that copies me. Finally, someone who will understand my jokes.)' },
  { who: 'Director Malvane (radio)', text: 'Excellent work, Mr. Rowe. Do keep going. We will be right behind you. Respectfully.' },
];

export const ACT8_INTRO: StoryPage[] = [
  { who: 'Jin', text: '(The Pharaoh\'s key fits a door under the ruins. The door is made of mirrors. I look great. Suspiciously great.)', bg: 0x0a1418 },
  { who: 'Director Malvane (radio)', text: 'The Vault of Echoes. Mind the reflections, Mr. Rowe. They hold grudges.' },
  { who: 'Jin', text: '(He keeps calling. He never says why. Classic villain phone etiquette.)' },
];

export const ACT8_OUTRO: StoryPage[] = [
  { who: 'Celeste', text: 'Jin! Director Malvane froze Mother\'s accounts! ...Fine. I will help. ONCE. Do not make it weird.', bg: 0x0a1418 },
  { who: 'Celeste', text: 'He took the relic to the First Armory, under Association HQ. Mother says it has a vending machine. I want a snack.' },
  { who: 'Brax Tolle', text: 'Dad says if I help, he restores my allowance. So. I am helping. For money. Like a professional.' },
  { who: 'Jin', text: '(An S-rank in pencil, a sulking B-rank and a girl who wants snacks. The best team I have ever had.)' },
];

export const BOOK2_ENDING: StoryPage[] = [
  { who: 'Director Malvane', text: 'You cannot arrest the Director of the Association! I wrote the rules!', bg: 0x12121a },
  { who: 'Examiner Vos', text: 'We can. I have the form. This time... in pen.' },
  { who: 'Jin', text: '(The First Gun was a plain pistol. Taped to the grip, a sticker: "INFINITE AMMO". The original cheat.)' },
  { who: 'Celeste', text: 'So... the vending machine. Does it take credits? I have NONE. Mother is under oath.' },
  { who: 'Brax Tolle', text: 'Allowance restored! ...Rowe. You were okay today. Do not tell anyone I said that.' },
  { who: 'Association', text: 'Jin Rowe. Rank on file: S. In pen. Please stop bringing us directors.' },
  { who: 'Jin', text: '(Officially S-rank. I will miss being underestimated. Mostly I will miss the discount.)' },
];

// ---------------------------------------------------------------- Book Three: the Patch Notes (NEW 2026-12-08)

export const BOOK3_INTRO: StoryPage[] = [
  { who: 'SYSTEM', text: 'DING! Notice: unauthorised modification "INFINITE AMMO" detected on user Jin Rowe. A patch has been scheduled.', bg: 0x1a0808 },
  { who: 'Jin', text: '(The System that gave me my cheat wants it back. Customer service has a sense of humour.)' },
  { who: 'Examiner Vos (radio)', text: 'Rowe. The sky over West City has a crack in it. The crack is... loading.' },
  { who: 'Celeste', text: 'Mother says the sky is evidence now too. Everything is evidence. I live in a hotel.' },
  { who: 'Jin', text: '(Patch 1.0.1 is coming. I would like to file a bug report. With bullets.)' },
];

export const ACT10_OUTRO: StoryPage[] = [
  { who: 'SYSTEM', text: 'DING! Patch 1.0.1 failed to apply. Retrying in a test environment.', bg: 0x1a0808 },
  { who: 'Jin', text: '(They are moving me to the test server. I have never been so flattered.)' },
  { who: 'Brax Tolle', text: 'Dad says the hole in the sky is a tax write-off now. He is VERY happy with you.' },
];

export const ACT11_INTRO: StoryPage[] = [
  { who: 'Jin', text: '(Green walls. Floating numbers. Something called "QA Tester #4" is staring at me with a clipboard.)', bg: 0x081008 },
  { who: 'QA Tester #4', text: 'Reproducing the bug. Step one: shoot him. Step two: see if he dies. Step three: lunch.' },
  { who: 'Jin', text: '(Step two is where everyone gets stuck.)' },
];

export const ACT11_OUTRO: StoryPage[] = [
  { who: 'SYSTEM', text: 'DING! Patch 1.0.2 failed. Ticket escalated to: THE ADMINISTRATOR.', bg: 0x081008 },
  { who: 'Examiner Vos (radio)', text: 'Rowe, the moon just asked me for a password. I said "pencil". It did not work.' },
  { who: 'Jin', text: '(One level up from the test server: the place with the password. Let us go and guess it.)' },
];

export const BOOK3_ENDING: StoryPage[] = [
  { who: 'The Administrator', text: '...Closing ticket number one: "INFINITE AMMO". Resolution: WON\'T FIX.', bg: 0x1a1608 },
  { who: 'SYSTEM', text: 'DING! Infinite Magazine: working as intended. Thank you for your patience.' },
  { who: 'Jin', text: '(Working as intended. The best review I have ever had.)' },
  { who: 'Celeste', text: 'Does this mean the sky gives the house back? No? ...I am keeping the hotel slippers.' },
  { who: 'Examiner Vos', text: 'Rank: S. In pen. I have also stapled it. Twice.' },
  { who: 'Brax Tolle', text: 'Dad says I can be your sidekick. Paid. By the hour. Starting yesterday.' },
  { who: 'Jin', text: '(Officially: S-rank, unpatched, infinite. Unofficially: still the F-rank who carried the bags. I kept one. For loot.)' },
];

// Jin's in-fight barks (captions during play).
/** Said after a wheel spin, by the passive it landed on. */
export const PASSIVE_LINES: string[] = [
  'Five shells. Now infinite. The maths just changed.',
  'Every kill, a little more range. Eventually, everything is in range.',
  '+1% damage per kill. Compound interest, but violent.',
  'Armour is now a suggestion. Also, bullets go through people. Lines are efficient.',
  'Kills heal me. So the cure for danger is more danger.',
  'Every third hit kills. Bosses get a glowing "shoot here" sticker.',
  'I can hear heartbeats. Hiding is now a social construct.',
  'Every kill stores a shield layer. I am going to need a bigger counter.',
  'Bullets that go around corners. Physics has left the chat.',
  'I know kung fu. And knife fu. Dash through things to cut them.',
  'Stronger every kill. My knife now has opinions.',
  'Faster every kill. Soon I will arrive before I leave.',
];

/** Said every third wave in the Hunting Grounds. */
export const HUNT_LINES = [
  '(Grinding. The oldest cheat in the book, and it is in every book.)',
  '(Another wave. My trigger finger is filing for overtime.)',
  '(Every kill makes the next act easier. Every kill also makes me smell worse.)',
];

/** Said once per run at these kill counts. */
export const KILL_LINES: [number, string][] = [
  [10, 'It\'s not bravery. It\'s maths.'],
  [60, 'Like mowing a lawn. Except the grass screams and has teeth.'],
  [200, 'I\'ve stopped counting. The system hasn\'t.'],
  [500, 'Five hundred. My trigger finger has its own level now.'],
  [900, 'Somewhere, an accountant is crying over my ammo bill. It\'s zero.'],
];
