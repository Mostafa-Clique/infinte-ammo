// The act scripts. Each drives the ActScene through its script API.
// Pacing: every plot inside an act opens with a chapter card, plot beats are cutscenes (world frozen),
// and a breather follows each fight so the story does not run into itself.
import { EXAM_DAMAGE_CAP, HUNT, HUNT_MOBS, M, STORM, TRIAL1, type EnemyKind } from '../config/balance';
import { huntWaves } from '../systems/PowerCurve';
import { TRIAL3_ANSWERS, TRIAL3_CORRECT, TRIAL3_QUESTION, TRIAL3_WRONG } from '../config/script';
import { award } from '../core/achieve';
import { bus } from '../core/events';
import { run } from '../core/RunState';
import type { Enemy } from '../entities/Enemy';
import type { ActScene } from './ActScene';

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

const me = (s: ActScene) => ({ x: s.px, y: s.py });

// ---------------------------------------------------------------- Act 1

async function act1(s: ActScene): Promise<void> {
  const skeeve = s.npc('Foreman Skeeve', 260, 500, 'chars/thug');
  const wang = s.npc('Old Wang', 300, 700, 'chars/hero_alt');
  await s.chapter('ACT 1', 'The Goblin Sewer');
  await s.cut([
    { who: 'Foreman Skeeve', text: 'Tunnel three, rookies. Shout if you see anything green.', focus: skeeve },
    { who: 'Jin', text: '(Everything down here is green. Including the water.)', focus: me(s) },
  ]);
  s.objective('Clear the Goblin Sewer\nThe Rusty Pump overheats: stand in green sewage to cool it fast');
  await s.wait(2);
  for (let i = 0; i < 3; i++) s.spawn('goblin', 760, 520 + i * 70);
  await s.cut([
    { who: 'Foreman Skeeve', text: 'Three goblins! RUN!', focus: { x: 760, y: 590 } },
    { who: 'Old Wang', text: 'M-my legs won\'t move...', focus: wang },
    { who: 'Jin', text: '(Five shells. Let\'s find out what "infinite" means.)', focus: me(s) },
  ]);
  skeeve.tx = 30; skeeve.ty = 300; skeeve.speed = 7 * M;
  wang.label.setText('Old Wang (frozen in fear)');
  await s.wait(1.6);
  s.removeNpc(skeeve);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([
    { who: 'Old Wang', text: 'Y-you killed them? With five shells?', focus: wang },
    { who: 'Jin', text: '(Seven shots fired. The counter still says five. I should not be this calm about that.)' },
    { who: 'Old Wang', text: 'I\'m going home. I\'m getting a desk job. Good luck, kid.' },
  ]);
  wang.label.setText('Old Wang'); wang.tx = 30; wang.ty = 900;
  await s.wait(2);
  s.removeNpc(wang);
  await s.beat();

  await s.chapter('Part 2', 'Deeper Tunnels');
  s.objective('Deeper tunnels: wave 1 of 2');
  await Promise.all([s.stream('goblin', 22, 3), s.stream('goblinWarrior', 3, 0.4)]);
  await s.cleared();
  s.say('Jin', '(Quiet. Too quiet. Goblins are never quiet. They are regrouping.)', 3.5);
  await s.beat(4);
  s.objective('Deeper tunnels: wave 2 of 2');
  await Promise.all([s.stream('goblin', 30, 4), s.stream('goblinWarrior', 6, 0.6)]);
  await s.cleared();
  await s.beat();

  await s.chapter('Part 3', 'Commander Grukk');
  s.objective('The Goblin Commander');
  const boss = s.spawn('goblinCommander', 1850, 600);
  await s.cut([
    { who: 'Goblin Commander', text: 'PUNY HUMAN! I am COMMANDER GRUKK of the West Sewer! Bow, and I shall eat you QUICKLY!', focus: boss },
    { who: 'Jin', text: '...That was the intro speech? Okay.', focus: me(s) },
  ]);
  s.bossBar(boss);
  const lost0 = s.hpLost;
  await s.until(() => !boss.alive);
  if (s.hpLost === lost0) award('cleanSewer');
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: 'Magic core: 15,000 credits. Goblin dental plan: cancelled.' }]);
  run.ensureLevel(4);
  await s.wait(1.5);
}

// ---------------------------------------------------------------- Act 2

async function act2(s: ActScene): Promise<void> {
  let phase = 'Survive the entrance swarm';
  let done = false;
  await s.chapter('ACT 2', 'The Newcomer Exam');
  const clock = async () => {
    while (!done) {
      const left = Math.max(1, 4 * 3600 - s.t * 45);
      const h = Math.floor(left / 3600); const m = Math.floor((left % 3600) / 60); const sec = Math.floor(left % 60);
      s.objective(`NEWCOMER EXAM   clock ${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}\n${phase}`);
      await s.wait(0.25);
    }
  };
  void clock();
  await s.cut([
    { who: 'Announcer', text: 'The gates are OPEN! Four hours, one nest, every camera in the city watching!' },
    { who: 'Jin', text: '(Hundreds of spiders at the entrance. The density is rigged. Cute.)', focus: me(s) },
  ]);
  await Promise.all([s.stream('worker', 60, 6), s.stream('spinner', 8, 0.5), s.stream('poison', 6, 0.4)]);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([
    { who: 'Chen Hao', text: 'He... cleared the whole entrance alone?! We were about to die!' },
    { who: 'Jin', text: '(Deeper in, something big is screaming. And someone is shouting "MINE".)' },
  ]);
  await s.beat();

  // The Spider General: the rival squad has been chipping it for ten minutes.
  await s.chapter('Part 2', 'The Spider General');
  run.ensureLevel(6);
  phase = 'STEAL the Spider General: when it is under 35%, hit the glowing VITAL SPOT (30% rule)';
  const gen = s.spawn('general', 1600, 700);
  gen.hp = gen.maxHp * 0.6;
  gen.rivalFight = true;
  const rivals = [
    s.npc('Brax Tolle', 1500, 560, 'chars/bodyguard_alt'),
    s.npc('Tank (C-rank gear)', 1700, 560, 'chars/bodyguard'),
    s.npc('Healer', 1600, 860, 'chars/elite_alt'),
  ];
  await s.cut([
    { who: 'Brax Tolle', text: 'Ten minutes on this thing. Stay back, F-rank. It\'s MINE.', focus: gen },
    { who: 'Jin', text: '(The 30% rule: whoever lands a single hit worth 30% of its health takes everything. My Gaze says "shoot here".)', focus: me(s) },
  ]);
  rivals.forEach((n) => { n.orbit = gen; });
  s.bossBar(gen);
  let stolen = false;
  const off = bus.on('steal', () => { stolen = true; });
  while (gen.alive) {
    await s.wait(0.25);
    if (!gen.alive) break;
    gen.hp -= 0.25 * 55;
    if (gen.hp <= 0) s.killEnemy(gen, false, true);
  }
  off();
  await s.beat(1.2);
  if (stolen) {
    award('thief');
    await s.cut([
      { who: 'Jin', text: 'Participation trophy. You can keep the corpse.', focus: me(s) },
      { who: 'Brax Tolle', text: 'THAT WAS MY KILL! ...Twins. Deal with him. Quietly.', focus: rivals[0] },
    ]);
  } else {
    await s.cut([
      { who: 'Brax Tolle', text: 'Ha! Mine. Know your place, trash. ...Twins. Deal with him anyway.', focus: rivals[0] },
      { who: 'Jin', text: '(Fine. He\'s sending assassins. I\'ll farm those.)', focus: me(s) },
    ]);
  }
  rivals.forEach((n) => { n.orbit = undefined; n.tx = 2380; n.ty = 700; });
  await s.wait(3);
  rivals.forEach((n) => s.removeNpc(n));
  await s.beat();

  // Twin shadow assassins: a scripted duel, not a stray kill in a crowd.
  await s.chapter('Part 3', 'Two Heartbeats');
  run.ensureLevel(7);
  phase = 'Twin Shadow Assassins: invisible unless inside your perception ring';
  const [ax, ay] = s.ringPoint(s.px, s.py, 9 * M);
  const twinA = s.spawn('twin', ax, ay);
  const [bx, by] = s.ringPoint(s.px, s.py, 9 * M);
  const twinB = s.spawn('twin', bx, by);
  twinA.sprite.setAlpha(1); twinB.sprite.setAlpha(1);
  await s.cut([
    { who: 'Jin', text: '(Two heartbeats. Coming fast, and very proud of being quiet.)', focus: me(s) },
    { who: 'Shadow Assassin', text: 'Brax Tolle sends his regards, F-rank.', focus: twinA },
    { who: 'Shadow Assassin', text: 'Quietly, he said. We are VERY quiet.', focus: twinB },
    { who: 'Jin', text: '(Stealth Rush is loud if you can hear blood. Let them come into my ring.)', focus: me(s) },
  ]);
  const t0 = s.t;
  await s.until(() => !twinA.alive && !twinB.alive);
  if (s.t - t0 < 20) award('twinsFast');
  await s.beat(1.5);
  await s.cut([
    { who: 'Brax Tolle (radio)', text: 'Twins? Report. TWINS?' },
    { who: 'Jin', text: '(I let it ring.)' },
  ]);
  s.objective('NEWCOMER EXAM\nA breather. Spiderlings in the walls.');
  await s.stream('spiderling', 10, 1.2);
  await s.cleared();
  await s.beat();

  // The Queen.
  await s.chapter('Part 4', 'The Spider Queen');
  run.ensureLevel(9);
  phase = 'Kill the Spider Queen (Ballistic Warp: bullets curve around pillars)';
  const queen = s.spawn('queen', 2250, 700);
  await s.cut([
    { who: 'Celeste (radio)', text: 'Brax, darling, burn the potions! Get me the Queen first kill and I\'ll be your girlfriend!', focus: queen },
    { who: 'Jin', text: '(I\'m already here. A hundred metres is basically point-blank now.)', focus: me(s) },
  ]);
  s.bossBar(queen);
  await s.until(() => !queen.alive);
  phase = 'Mop up';
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: 'Spatial storage bracelet. A pocket dimension. For loot. Finally, a bag.' }]);
  done = true;
  run.ensureLevel(10);
  await s.wait(1.5);
}

// ---------------------------------------------------------------- Act 3

async function act3(s: ActScene): Promise<void> {
  run.ensureLevel(10);
  await s.chapter('ACT 3', 'The Buffer Zone Factory');
  const scouts = [300, 700, 1100].map((y) => s.spawn('thug', 2250, y));
  await s.cut([
    { who: 'Jin', text: run.owned.includes('longwind') ? '(Three scouts at the far wall. Longwind time. Scroll or press a number to switch.)' : '(Three scouts, far away. Range +lots. Fine.)', focus: scouts[1] },
  ]);
  s.objective('Buffer Zone Factory: Iron Tiger\'s gang AND the Night Crows\nShoot red barrels');
  await s.cleared();
  await s.beat();

  await s.chapter('Part 2', 'Iron Tiger');
  await s.cut([
    { who: 'Iron Tiger', text: 'That\'s the brat who took Skeeve\'s hand! Fifteen boys! GET HIM!', focus: { x: 2200, y: 700 } },
    { who: 'Jin', text: '(Fifteen boys, one factory full of red barrels. They chose the venue.)', focus: me(s) },
  ]);
  s.objective('Iron Tiger\'s gang\nShoot red barrels');
  const tigerSpawn = (async () => { await s.wait(6); return s.spawn('tiger', 2200, 700); })();
  await s.stream('thug', 15, 1.4);
  const tiger = await tigerSpawn;
  s.bossBar(tiger);
  await s.until(() => !tiger.alive);
  await s.cleared();
  await s.beat();

  await s.chapter('Part 3', 'The Night Crows');
  const gh = s.spawn('ghostHand', 1800, 400);
  const raven = s.spawn('bloodRaven', 1800, 1000);
  gh.sprite.setAlpha(1);
  await s.cut([
    { who: 'Jin', text: '(Two A-ranks at fifty metres. They think they\'re hidden. They\'re breathing very loudly.)', focus: me(s) },
    { who: 'Ghost Hand', text: 'Shadow Clone. Which of us is real, little gunner?', focus: gh },
    { who: 'Blood Raven', text: 'Harlow pays double if you scream.', focus: raven },
    { who: 'Jin', text: '(Fake clones have no heartbeat. Perception ring says: that one.)', focus: me(s) },
  ]);
  s.objective('The Night Crows: Ghost Hand (fake clones have no heartbeat) and Blood Raven');
  s.bossBar(gh);
  const clones = async () => {
    while (gh.alive) {
      for (let i = 0; i < 3; i++) {
        const [cx, cy] = s.ringPoint(gh.x, gh.y, 60);
        const c = s.spawn('clone', cx, cy);
        c.isClone = true;
      }
      await s.wait(7);
    }
  };
  void clones();
  await s.until(() => !gh.alive);
  if (raven.alive) {
    s.bossBar(raven);
    await s.cut([{ who: 'Blood Raven', text: 'GHOST HAND! ...BLOODTHIRST FRENZY!', focus: raven }]);
  }
  await s.until(() => !raven.alive);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: '(Two Night Crows down. Somewhere across town, my uncle just dropped his cigar.)' }]);
  await s.wait(1.5);
}

// ---------------------------------------------------------------- Act 4

async function act4(s: ActScene): Promise<void> {
  run.ensureLevel(10);
  if (run.barrier.layers < 40) run.barrier.add(40 - run.barrier.layers);
  await s.chapter('ACT 4', 'The Bone Storm');
  await s.cut([
    { who: 'Jin', text: '(The storm eats 2 to 5 barrier layers a second. Each kill gives one back.)', focus: me(s) },
    { who: 'Jin', text: '(So: kill faster than the weather. Seventy-five seconds to the eye.)' },
  ]);
  s.startStorm();
  const lost0 = s.hpLost;
  let carry = 0;
  const total = STORM.duration;
  for (let elapsed = 0; elapsed < total; elapsed += 0.25) {
    const left = Math.ceil(total - elapsed);
    s.objective(`THE BONE STORM   reach the eye: ${left}s\nBarrier drain ${s.stormRate.toFixed(1)} layers/s   (no layers = HP drain)`);
    carry += STORM.spawnPerSec * 0.25 * (0.6 + (elapsed / total) * 0.8);
    while (carry >= 1) { carry -= 1; const [x, y] = s.ringPoint(s.px, s.py, 9 * M + Math.random() * 6 * M); s.spawn('boneBeast', x, y); }
    if (Math.abs(elapsed - 25) < 0.01) run.ensureLevel(11);
    if (Math.abs(elapsed - 50) < 0.01) run.ensureLevel(12);
    if (Math.abs(elapsed - 40) < 0.01) s.say('Night Crow Spy', '(far away) ...nobody survives that. Reporting him dead.', 3.5);
    await s.wait(0.25);
  }
  s.stopStorm();
  if (s.hpLost === lost0) award('eyeWitness');
  run.ensureLevel(12);
  for (const e of [...s.enemies]) if (e.alive) s.killEnemy(e, false);
  s.objective('The Eye of the Storm');
  await s.beat(2);
  await s.cut([{ who: 'Jin', text: '(Silence. The first person in a century to reach the eye. I should have brought snacks.)' }]);
  await s.wait(1.5);
}

// ---------------------------------------------------------------- Act 5

async function act5(s: ActScene): Promise<void> {
  await s.chapter('ACT 5', 'Trial One: Heart of the Bullet');
  await s.cut([
    { who: 'Monument', text: 'TRIAL ONE: HEART OF THE BULLET. YOUR PASSIVES ARE SEALED. THE STARTER PISTOL ONLY.' },
    { who: 'Jin', text: `(${TRIAL1.targets} targets in ${TRIAL1.time} seconds. No cheats. Just me and a pistol. Rude.)` },
  ]);
  run.passives.sealed = true;
  s.forcedWeapon = 'nova';
  let passed = false;
  let attempts = 0;
  while (!passed) {
    attempts += 1;
    let hits = 0;
    const targets: Enemy[] = [];
    const spawnTarget = () => { const [x, y] = s.ringPoint(s.px, s.py, 200 + Math.random() * 300); targets.push(s.spawn('target', x, y)); };
    s.onEnemyKilled = (e) => { if (e.kind === 'target') { hits += 1; spawnTarget(); } };
    for (let i = 0; i < 3; i++) spawnTarget();
    const start = s.t;
    while (s.t - start < TRIAL1.time && hits < TRIAL1.targets) {
      s.objective(`TRIAL 1: Heart of the Bullet (passives SEALED, starter pistol)\nTargets ${hits} / ${TRIAL1.targets}    time ${Math.ceil(TRIAL1.time - (s.t - start))}s`);
      await s.wait(0.1);
    }
    s.onEnemyKilled = null;
    for (const t of targets) if (t.alive) t.destroy();
    s.enemies = s.enemies.filter((e) => e.alive);
    if (hits >= TRIAL1.targets) {
      passed = true;
      if (attempts === 1) award('steadyHand');
      await s.cut([{ who: 'Monument', text: `${hits} OF ${TRIAL1.targets}. GRANTED: INSTINCTIVE SHOT.` }]);
    } else {
      await s.cut([{ who: 'Monument', text: 'INSUFFICIENT. AGAIN. (The monument is patient. It has had 3,000 years of practice.)' }]);
    }
  }
  run.passives.sealed = false;
  s.forcedWeapon = null;
  await s.beat();

  // Trial 2: Soul of Slaughter.
  await s.chapter('Trial Two', 'Soul of Slaughter');
  const guardian = s.spawn('guardian', 1600, 650);
  await s.cut([
    { who: 'Monument', text: 'DEFEAT THE LORD ANCIENT BONE GUARDIAN. LEVEL FIFTY. GRANDMASTER TIER.', focus: guardian },
    { who: 'Jin', text: '(It still has a "shoot here" sticker.)', focus: me(s) },
  ]);
  s.objective('TRIAL 2: Soul of Slaughter. Defeat the Lord Ancient Bone Guardian (Lv 50)');
  s.bossBar(guardian);
  const t0 = s.t;
  await s.until(() => !guardian.alive);
  const secs = Math.round(s.t - t0);
  if (secs < 45) award('speedSlaughter');
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Monument', text: `${secs} SECONDS. ...GRANTED: SOUL OF SLAUGHTER.` }]);
  await s.beat();

  // Trial 3: the question.
  await s.chapter('Trial Three', 'The Final Question');
  s.objective('TRIAL 3: The Final Question');
  let note: string | undefined;
  for (;;) {
    const pick = await s.ask(TRIAL3_QUESTION, note, TRIAL3_ANSWERS);
    if (pick === TRIAL3_CORRECT) break;
    note = TRIAL3_WRONG[pick];
  }
  await s.cut([{ who: 'Jin', text: 'The will of the one who holds it. A gun that refuses to miss is just a promise with a trigger.' }]);
  run.spiritGunner = true;
  run.progression.cap = 60;
  const ni = run.owned.indexOf('nova');
  if (ni >= 0) run.owned[ni] = 'silver'; else run.owned.push('silver');
  run.weapon = 'silver';
  s.flashBanner('F-RANK SHATTERS  ->  SPIRIT GUNNER', 'Level cap 60. Instinctive Shot: aim snaps to targets. Nova evolves into SILVER SOUL.');
  await s.wait(4);
  await s.cut([{ who: 'SYSTEM', text: 'DING! Class evolved: Spirit Gunner (Unique Inheritance). Silver Soul acquired.' }]);
  await s.beat();

  // Finale.
  await s.chapter('Finale', 'The Showdown');
  await s.cut([
    { who: 'Uncle Harlow', text: 'There he is! Elites, KILL HIM and take the treasure!', focus: { x: 1700, y: 650 } },
    { who: 'Jin', text: '(Twelve family elites. I used to carry their bags.)', focus: me(s) },
  ]);
  s.objective('The Showdown: the Harlow family elites');
  for (let i = 0; i < 12; i++) s.spawn('elite');
  await s.cleared();
  await s.beat();
  const warden = s.spawn('warden', 1700, 650);
  const uncle = s.spawn('uncle', 1900, 650);
  uncle.invulnerable = true;
  const guards = [s.spawn('bodyguard', 1820, 590), s.spawn('bodyguard', 1820, 710)];
  warden.invulnerable = true;
  await s.cut([
    { who: 'Grave Warden', text: 'Hold. Jin Rowe. Join the Night Crows. You will be my vice leader.', focus: warden },
    { who: 'Jin', text: 'If you can beat me, I\'ll consider joining. Not as vice leader. As the leader.', focus: me(s) },
    { who: 'Uncle Harlow', text: '*hides behind his bodyguards, exactly like ten years ago*', focus: uncle },
  ]);
  s.objective('The Showdown: the Grave Warden, his Crows and the bodyguards');
  s.bossBar(warden);
  warden.invulnerable = false;
  const crows = [0, 1, 2, 3].map(() => { const [x, y] = s.ringPoint(s.px, s.py, 8 * M); return s.spawn('crow', x, y); });
  await s.until(() => !warden.alive && crows.every((c) => !c.alive) && guards.every((g) => !g.alive));
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: '(Night Crows: under new management.)' }]);
  await s.wait(1);
}

// ---------------------------------------------------------------- Bonus chapter: the S-rank Exam

async function act6(s: ActScene): Promise<void> {
  run.passives.sealed = false;
  await s.chapter('BONUS CHAPTER', 'The Association\'s S-rank Exam');
  await s.cut([
    { who: 'Examiner Vos', text: 'Jin Rowe. Officially F-rank. Unofficially, a problem. The Association tests its problems.' },
    { who: 'Jin', text: '(Paperwork with extra steps. Fine.)' },
    { who: 'Examiner Vos', text: 'Exam rules. The Association Limiter caps your damage stacks at double. And my examiners have no weak spots to glow at.' },
    { who: 'Jin', text: '(So: no cheat stickers, and the maths is capped. A fair fight. How rude.)' },
    { who: 'Examiner Vos', text: 'Three rounds. No breaks. Begin.' },
  ]);
  run.passives.damageCap = EXAM_DAMAGE_CAP;

  await s.chapter('Round 1', 'The Gauntlet');
  s.objective('S-RANK EXAM  Round 1: the Gauntlet');
  await Promise.all([s.stream('crow', 8, 0.6), s.stream('elite', 14, 0.9), s.stream('bodyguard', 4, 0.3)]);
  await s.cleared();
  await s.beat();

  await s.chapter('Round 2', 'Family Matters');
  const cel = s.spawn('celeste', 1700, 650);
  await s.cut([
    { who: 'Celeste', text: 'Jin! Mother says if I beat you, the Association gives us the house back!', focus: cel },
    { who: 'Jin', text: '(Nobody told her the house is evidence now.)', focus: me(s) },
    { who: 'Celeste', text: 'Frost Lance! I trained for MONTHS!', focus: cel },
  ]);
  s.objective('S-RANK EXAM  Round 2: Celeste Harlow, S-rank (her lances slow you)');
  s.bossBar(cel);
  const guards = async () => {
    while (cel.alive) {
      await s.wait(12);
      if (!cel.alive) break;
      for (let i = 0; i < 3; i++) s.spawn('elite');
      s.say('Celeste', 'Family elites! Protect your young miss!', 2.5);
    }
  };
  void guards();
  await s.until(() => !cel.alive);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([
    { who: 'Celeste', text: '...This isn\'t over! I\'m telling Mother!', focus: me(s) },
    { who: 'Jin', text: '(Your mother is under oath, Celeste. She is telling everyone everything.)' },
  ]);
  await s.beat();

  await s.chapter('Round 3', 'The Iron Saint');
  const vos = s.spawn('examiner', 1750, 650);
  await s.cut([
    { who: 'Examiner Vos', text: 'I am the exam. Level seventy. Iron Saint. I have failed four hundred S-rank candidates.', focus: vos },
    { who: 'Jin', text: '(Four hundred and one is a nice number. Shame about the one.)', focus: me(s) },
  ]);
  s.objective('S-RANK EXAM  Round 3: Examiner Vos\nPaperwork phases at 66% and 33%: clear his assistants to break the seal');
  s.bossBar(vos);
  for (const at of [0.66, 0.33]) {
    await s.until(() => !vos.alive || vos.hp <= vos.maxHp * at);
    if (!vos.alive) break;
    vos.invulnerable = true;
    await s.cut([{ who: 'Examiner Vos', text: 'PAPERWORK PHASE. Assistants: file him.', focus: vos }]);
    const helpers = [0, 1, 2, 3].map(() => { const [x, y] = s.ringPoint(s.px, s.py, 8 * M); return s.spawn('crow', x, y); });
    helpers.push(s.spawn('bodyguard', vos.x - 80, vos.y), s.spawn('bodyguard', vos.x + 80, vos.y));
    await s.until(() => helpers.every((h) => !h.alive));
    vos.invulnerable = false;
    s.say('Jin', '(Seal broken. Back to the exam.)', 2.5);
  }
  await s.until(() => !vos.alive);
  await s.cleared();
  run.passives.damageCap = null;
  award('sExam');
  if (!run.flags.usedCharm && run.score.kills < 600) award('sExamClean');
  await s.beat(1.5);
  await s.cut([
    { who: 'Examiner Vos', text: '...Passed. I will write "S-rank" on the form. In pencil.' },
    { who: 'Jin', text: '(Officially F-rank. Unofficially S-rank. In pencil. I can live with that.)' },
  ]);
  await s.wait(1);
}

// ---------------------------------------------------------------- Book Two (NEW 2026-12-07)
// Every enemy here is written at 1x and scaled by the power curve (PowerCurve.actScale):
// HP by the expected Damage Amplification, hits by the expected max HP, counts by s.n().

async function act7(s: ActScene): Promise<void> {
  await s.chapter('ACT 7', 'The Sunken Ruins');
  await s.cut([
    { who: 'Jin', text: '(The map says "X". The sand says "hhhhhh". Sand should not breathe.)', focus: me(s) },
    { who: 'Jin', text: '(Three thousand years of naps, and I am the alarm clock.)' },
  ]);
  s.objective('The Sunken Ruins: the dead are awake and annoyed');
  await Promise.all([s.stream('mummy', s.n(30), 3), s.stream('mummyPriest', s.n(6), 0.5)]);
  await s.cleared();
  s.say('Jin', '(Tomb Guardians next. Heavy armour. Spirit penetration says hello.)', 3.5);
  await s.beat(3.5);
  await Promise.all([s.stream('mummy', s.n(24), 3), s.stream('tombGuardian', s.n(4), 0.4)]);
  await s.cleared();
  await s.beat();

  await s.chapter('Part 2', 'The Tolle Expedition');
  // Parked (an NPC prop) while the mercenaries fight, so "area cleared" does not wait on it.
  const parked = s.npc('"Dad\'s Credit Card" Mk II (parked)', 2000, 700, 'chars/braxMech');
  parked.sprite.setScale(2.4); parked.speed = 0;
  const mech = { x: 2000, y: 700 };
  await s.cut([
    { who: 'Brax Tolle', text: 'Behold! "Dad\'s Credit Card", Mark TWO! Forty tonnes of financing!', focus: mech },
    { who: 'Jin', text: '(He named the mech after the payment method. Respect.)', focus: me(s) },
    { who: 'Brax Tolle', text: 'Mercenaries! Twelve of you! Professionals! Do something professional!', focus: mech },
  ]);
  s.objective('The Tolle Expedition: clear the mercenaries');
  await s.stream('merc', s.n(12), 1.2);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Brax Tolle', text: 'Fine! I will do it MYSELF! Engaging... um... the big red button!', focus: mech }]);
  s.removeNpc(parked);
  const boss = s.spawn('braxMech', 2000, 700);
  s.objective('Brax Tolle in "Dad\'s Credit Card" Mk II');
  s.bossBar(boss);
  await s.until(() => !boss.alive);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([
    { who: 'Brax Tolle', text: '*climbs out of the smoke* This isn\'t over! I\'m telling my DAD!', focus: boss },
    { who: 'Jin', text: '(Celeste tells her mother. Brax tells his dad. I tell no one. I am an orphan with a gun.)', focus: me(s) },
  ]);
  await s.beat();

  await s.chapter('Part 3', 'The Pharaoh\'s Tax');
  const ph = s.spawn('pharaoh', 2050, 700);
  ph.invulnerable = true;
  await s.cut([
    { who: 'Pharaoh Ankhet', text: 'WHO DISTURBS THE SLEEP OF ANKHET? ...Wait. Do you have a permit?', focus: ph },
    { who: 'Jin', text: 'I have infinite ammo.', focus: me(s) },
    { who: 'Pharaoh Ankhet', text: 'That is not a permit. GUARDS! Tax him! Tax him to DEATH!', focus: ph },
    { who: 'Jin', text: '(No glowing "shoot here" sticker. Ancient things learned to cover their weak spots.)', focus: me(s) },
  ]);
  ph.invulnerable = false;
  s.objective('Pharaoh Ankhet (no vital spots; he summons mummies)');
  s.bossBar(ph);
  await s.until(() => !ph.alive);
  for (const e of [...s.enemies]) if (e.alive && e.kind === 'mummy') s.killEnemy(e, false);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: '(The Pharaoh\'s crown had a key in it. A vault key. Of course it did.)' }]);
  await s.wait(1.5);
}

async function act8(s: ActScene): Promise<void> {
  await s.chapter('ACT 8', 'The Vault of Echoes');
  await s.cut([
    { who: 'Jin', text: '(Crystal walls. Every footstep comes back twice. One of them is not mine.)', focus: me(s) },
  ]);
  s.objective('The Vault of Echoes: the crystal halls');
  await Promise.all([s.stream('crystalGuardian', s.n(8), 0.8), s.stream('hollowArmour', s.n(8), 0.7), s.stream('phantom', s.n(8), 0.6)]);
  await s.cleared();
  s.say('Jin', '(Phantoms. My perception ring sees them. The ring is very smug about it.)', 3.5);
  await s.beat(3.5);
  await Promise.all([s.stream('phantom', s.n(10), 0.9), s.stream('crystalGuardian', s.n(10), 0.9)]);
  await s.cleared();
  await s.beat();

  await s.chapter('Part 2', 'Mirror, Mirror');
  const echo = s.spawn('echo', 1600, 700);
  echo.invulnerable = true;
  await s.cut([
    { who: 'Echo of Jin', text: '(Every kill you ever made, I remember. Every joke too. Mostly the bad ones.)', focus: echo },
    { who: 'Jin', text: 'You copied my kills? Then you copied my homework. Cheater.', focus: me(s) },
    { who: 'Echo of Jin', text: '(Shoot first. Talk in brackets later.)', focus: echo },
  ]);
  echo.invulnerable = false;
  s.objective('Mirror, Mirror: beat the Echo of Jin (it fires as fast as you)');
  s.bossBar(echo);
  const lost0 = s.hpLost;
  const helpers = async () => {
    while (echo.alive) {
      await s.wait(10);
      if (!echo.alive) break;
      for (let i = 0; i < s.n(3); i++) s.spawn('phantom');
    }
  };
  void helpers();
  await s.until(() => !echo.alive);
  if (s.hpLost === lost0) award('echoClean');
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: '(It vanished laughing at my joke. Good taste. Terrible ending.)' }]);
  await s.beat();

  await s.chapter('Part 3', 'The Director');
  const mal = s.npc('Director Malvane', 1650, 700, 'chars/malvane');
  await s.cut([
    { who: 'Director Malvane', text: 'Bravo, Mr. Rowe. You opened the door. The Association will take it from here.', focus: mal },
    { who: 'Jin', text: '(He said "thank you" without saying it. Nobody is polite before a heist.)', focus: me(s) },
    { who: 'Director Malvane', text: 'The First Gun belongs in the First Armory. Enforcers, please file Mr. Rowe under "missing".', focus: mal },
  ]);
  mal.tx = 2150; mal.ty = 700; mal.speed = 6 * M;
  await s.wait(1.5);
  s.removeNpc(mal);
  s.objective('The Director\'s enforcers: get out of the Vault');
  await Promise.all([s.stream('enforcer', s.n(12), 1), s.stream('hollowArmour', s.n(6), 0.5)]);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: '(He took the relic. He left the enforcers. He did not leave a tip.)' }]);
  await s.wait(1.5);
}

async function act9(s: ActScene): Promise<void> {
  await s.chapter('ACT 9', 'The First Armory');
  const cel = s.npc('Celeste', 360, 600, 'chars/elite');
  const brax = s.npc('Brax Tolle', 360, 900, 'chars/bodyguard_alt');
  await s.cut([
    { who: 'Celeste', text: 'Frost Lance is on cooldown. Morally. I am here for the vending machine.', focus: cel },
    { who: 'Brax Tolle', text: 'I brought a sandwich. And moral support. Mostly the sandwich.', focus: brax },
    { who: 'Jin', text: '(Stay behind me. Way behind me. Infinite-ammo behind me.)', focus: me(s) },
  ]);
  s.objective('The First Armory: enforcers and drones');
  await Promise.all([s.stream('enforcer', s.n(16), 0.9), s.stream('drone', s.n(24), 1.4)]);
  await s.cleared();
  s.say('Celeste', 'There! Golems! Big ones! I will... cheer. Very loudly.', 3.5);
  await s.beat(3);
  await Promise.all([s.stream('armoryGolem', s.n(5), 0.4), s.stream('drone', s.n(20), 2)]);
  await s.cleared();
  await s.beat();

  await s.chapter('Part 2', 'The Armory Titan');
  const titan = s.spawn('titan', 2200, 750);
  titan.invulnerable = true;
  await s.cut([
    { who: 'Director Malvane (radio)', text: 'Meet the Armory Titan. Built to guard the First Gun. Also from Gun.', focus: titan },
    { who: 'Brax Tolle', text: 'It is bigger than my mech! That is not FAIR! Who is financing THAT?', focus: brax },
    { who: 'Jin', text: '(Taxpayers, Brax. Taxpayers.)', focus: me(s) },
  ]);
  titan.invulnerable = false;
  s.objective('The Armory Titan (it charges: dash sideways)');
  s.bossBar(titan);
  await s.until(() => !titan.alive);
  await s.cleared();
  await s.beat();

  await s.chapter('Finale', 'Director Malvane');
  const mal = s.spawn('malvane', 2200, 750);
  mal.invulnerable = true;
  await s.cut([
    { who: 'Director Malvane', text: 'Do you know why there are no S-ranks under thirty, Mr. Rowe? I audit them.', focus: mal },
    { who: 'Jin', text: '(He has the relic on his belt. A pistol with a sticker. I would know that sticker anywhere.)', focus: me(s) },
    { who: 'Director Malvane', text: 'AUDIT PHASE. Enforcers, he is overdue.', focus: mal },
  ]);
  mal.invulnerable = false;
  s.objective('Director Malvane\nAudit phases at 66% and 33%: clear the enforcers to break his seal');
  s.bossBar(mal);
  for (const at of [0.66, 0.33]) {
    await s.until(() => !mal.alive || mal.hp <= mal.maxHp * at);
    if (!mal.alive) break;
    mal.invulnerable = true;
    await s.cut([{ who: 'Director Malvane', text: at > 0.5 ? 'AUDIT! Enforcers: itemise him!' : 'FINAL AUDIT! Golems: depreciate him!', focus: mal }]);
    const team = at > 0.5
      ? Array.from({ length: s.n(6) }, () => { const [x, y] = s.ringPoint(s.px, s.py, 8 * M); return s.spawn('enforcer', x, y); })
      : Array.from({ length: s.n(3) }, () => { const [x, y] = s.ringPoint(s.px, s.py, 9 * M); return s.spawn('armoryGolem', x, y); });
    await s.until(() => team.every((h) => !h.alive));
    mal.invulnerable = false;
    s.say('Jin', '(Seal broken. Audit failed. Mine, not his.)', 2.5);
  }
  await s.until(() => !mal.alive);
  await s.cleared();
  if (!run.flags.diedB2 && !run.flags.charmB2) award('bookTwo');
  await s.beat(1.5);
  await s.cut([
    { who: 'Director Malvane', text: '...You shot the audit. Nobody shoots the audit.', focus: me(s) },
    { who: 'Jin', text: '(Somebody had to.)' },
  ]);
  s.removeNpc(cel); s.removeNpc(brax);
  await s.wait(1);
}

// ---------------------------------------------------------------- Book Three (NEW 2026-12-08)
// Same rules as Book Two: enemies written at 1x, scaled by PowerCurve.actScale for these acts.

/** A boss fight with "patch phases": at each share of HP it seals itself until its adds are cleared. */
async function sealPhases(s: ActScene, boss: Enemy, phases: { at: number; line: string; adds: () => Enemy[] }[]): Promise<void> {
  for (const ph of phases) {
    await s.until(() => !boss.alive || boss.hp <= boss.maxHp * ph.at);
    if (!boss.alive) return;
    boss.invulnerable = true;
    await s.cut([{ who: boss.def.name, text: ph.line, focus: boss }]);
    const adds = ph.adds();
    await s.until(() => adds.every((a) => !a.alive));
    boss.invulnerable = false;
    s.say('Jin', '(Seal broken. Back to it.)', 2.5);
  }
}

const ring = (s: ActScene, kind: EnemyKind, n: number, r = 8 * M): Enemy[] =>
  Array.from({ length: s.n(n) }, () => { const [x, y] = s.ringPoint(s.px, s.py, r); return s.spawn(kind, x, y); });

async function act10(s: ActScene): Promise<void> {
  await s.chapter('ACT 10', 'The Sky Rift');
  await s.cut([
    { who: 'Jin', text: '(A crack in the sky, and it is raining imps. The forecast did not mention imps.)', focus: me(s) },
    { who: 'SYSTEM', text: 'DING! Patch 1.0.1 downloading... 3%... 3%... 3%...' },
  ]);
  s.objective('The Sky Rift: imps and brimstone fiends pour out');
  await Promise.all([s.stream('riftImp', s.n(34), 3), s.stream('riftFiend', s.n(8), 0.6)]);
  await s.cleared();
  s.say('Jin', '(Hellwings next. They dive. I dash. We all have our hobbies.)', 3.5);
  await s.beat(3.5);
  await Promise.all([s.stream('hellwing', s.n(8), 0.6), s.stream('riftImp', s.n(24), 2.5)]);
  await s.cleared();
  await s.beat();

  await s.chapter('Part 2', 'The Patch Notes');
  const herald = s.spawn('riftHerald', 1700, 700);
  herald.invulnerable = true;
  await s.cut([
    { who: 'The Rift Herald', text: 'HEAR THE PATCH NOTES, VERSION 1.0.1! "Infinite Ammo" will now be called "Some Ammo".', focus: herald },
    { who: 'Jin', text: '"Some" is not a number.', focus: me(s) },
    { who: 'The Rift Herald', text: '...The developers are aware of the issue.', focus: herald },
  ]);
  herald.invulnerable = false;
  s.objective('The Rift Herald (reads patch notes at you, loudly)');
  s.bossBar(herald);
  await s.until(() => !herald.alive);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: '(Patch notes: shredded. Something much bigger is climbing out of the crack. It has a tax form.)' }]);
  await s.beat();

  await s.chapter('Part 3', 'The Rift Tyrant');
  const ty = s.spawn('riftTyrant', 2100, 700);
  ty.invulnerable = true;
  await s.cut([
    { who: 'The Rift Tyrant', text: 'I AM THE ROLLBACK. EVERY KILL YOU MADE... I WILL UNDO.', focus: ty },
    { who: 'Jin', text: '(He wants my kill counter. He can have it when he pries it from my cold, infinite magazine.)', focus: me(s) },
  ]);
  ty.invulnerable = false;
  s.objective('The Rift Tyrant (no weak spots; he calls imps)');
  s.bossBar(ty);
  const lost0 = s.hpLost;
  await s.until(() => !ty.alive);
  if (s.hpLost === lost0) award('riftClean');
  for (const e of [...s.enemies]) if (e.alive && e.kind === 'riftImp') s.killEnemy(e, false);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: '(The crack closes with a sound like a modem. Somewhere, a server sighs.)' }]);
  await s.wait(1.5);
}

async function act11(s: ActScene): Promise<void> {
  await s.chapter('ACT 11', 'The Debug Room');
  await s.cut([
    { who: 'Jin', text: '(The floor is a circuit board. The walls flicker. One goblin from Act 1 is T-posing in the corner.)', focus: me(s) },
  ]);
  s.objective('The Debug Room: glitches, bugs and lag spikes (lag spikes slow you)');
  await Promise.all([s.stream('glitch', s.n(24), 2), s.stream('bug', s.n(24), 3), s.stream('lagSpike', s.n(4), 0.4)]);
  await s.cleared();
  s.say('Jin', '(The bugs are literal. The lag is personal.)', 3.5);
  await s.beat(3.5);
  await Promise.all([s.stream('glitch', s.n(20), 2), s.stream('lagSpike', s.n(5), 0.4)]);
  await s.cleared();
  await s.beat();

  await s.chapter('Part 2', 'QA Tester #4');
  const qa = s.spawn('qaTester', 1750, 700);
  qa.invulnerable = true;
  await s.cut([
    { who: 'QA Tester #4', text: 'Bug reported. Bug reproduced. Bug... escalated. Releasing the bugs!', focus: qa },
    { who: 'Jin', text: '(He is releasing bugs on purpose. That is the opposite of his job.)', focus: me(s) },
  ]);
  qa.invulnerable = false;
  s.objective('QA Tester #4 (he summons bugs)');
  s.bossBar(qa);
  const t0 = s.t;
  await s.until(() => !qa.alive);
  if (s.t - t0 < 60) award('bugReport');
  for (const e of [...s.enemies]) if (e.alive && e.kind === 'bug') s.killEnemy(e, false);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'QA Tester #4', text: '...Marking as "cannot reproduce". I am going to lunch.', focus: me(s) }]);
  await s.beat();

  await s.chapter('Part 3', 'The Patch Daemon');
  const pd = s.spawn('patchDaemon', 2000, 700);
  pd.invulnerable = true;
  await s.cut([
    { who: 'The Patch Daemon', text: 'I AM THE NERF. I HAVE FLATTENED A THOUSAND BUILDS. YOURS IS NEXT.', focus: pd },
    { who: 'Jin', text: '(You are the nerf. I am the buff. Only one of us has infinite ammo.)', focus: me(s) },
  ]);
  pd.invulnerable = false;
  s.objective('The Patch Daemon (it charges; it seals itself twice: clear the glitches)');
  s.bossBar(pd);
  await sealPhases(s, pd, [
    { at: 0.6, line: 'HOTFIX! Glitches, cover me!', adds: () => ring(s, 'glitch', 8) },
    { at: 0.3, line: 'EMERGENCY HOTFIX! Lag spikes, LAG HIM!', adds: () => ring(s, 'lagSpike', 4, 9 * M) },
  ]);
  await s.until(() => !pd.alive);
  await s.cleared();
  await s.beat(1.5);
  await s.cut([{ who: 'Jin', text: '(Nerf: deleted. The Debug Room goes quiet. The T-posing goblin waves goodbye.)' }]);
  await s.wait(1.5);
}

async function act12(s: ActScene): Promise<void> {
  await s.chapter('ACT 12', 'The Final Patch');
  const cel = s.npc('Celeste', 360, 620, 'chars/elite');
  const brax = s.npc('Brax Tolle', 360, 880, 'chars/bodyguard_alt');
  const vos = s.npc('Examiner Vos', 300, 750, 'chars/guardian_alt');
  vos.sprite.setScale(1.8);
  await s.cut([
    { who: 'Examiner Vos', text: 'The password was "pencil" after all. I have never been so insulted.', focus: vos },
    { who: 'Celeste', text: 'It is all gold up here. Mother would LOVE it. Mother is under oath.', focus: cel },
    { who: 'Brax Tolle', text: 'I am billing this by the hour.', focus: brax },
    { who: 'Jin', text: '(The admin server. Angels with clipboards. Let us close a ticket.)', focus: me(s) },
  ]);
  s.objective('The Final Patch: moderators, cherubs and daeva guards');
  await Promise.all([s.stream('moderator', s.n(9), 0.6), s.stream('cherub', s.n(26), 2.2)]);
  await s.cleared();
  s.say('Celeste', 'Big golden ones! I will hold the snacks!', 3.5);
  await s.beat(3);
  await Promise.all([s.stream('daeva', s.n(6), 0.5), s.stream('cherub', s.n(18), 2)]);
  await s.cleared();
  await s.beat();

  await s.chapter('Part 2', 'The Firewall');
  const oph = s.spawn('ophan', 2050, 750);
  oph.invulnerable = true;
  await s.cut([
    { who: 'Ophan, the Firewall', text: 'ACCESS DENIED. ACCESS DENIED. ACCESS-- why are you still walking?', focus: oph },
    { who: 'Jin', text: '(Penetration ignores armour. Apparently it also ignores firewalls.)', focus: me(s) },
  ]);
  oph.invulnerable = false;
  s.objective('Ophan, the Firewall (it summons cherubs)');
  s.bossBar(oph);
  await s.until(() => !oph.alive);
  for (const e of [...s.enemies]) if (e.alive && e.kind === 'cherub') s.killEnemy(e, false);
  await s.cleared();
  await s.beat();

  await s.chapter('Finale', 'The Administrator');
  const adm = s.spawn('admin', 2150, 750);
  adm.invulnerable = true;
  await s.cut([
    { who: 'The Administrator', text: 'User Jin Rowe. Your build is unbalanced. Your kill count is unbalanced. Your JOKES are unbalanced.', focus: adm },
    { who: 'Jin', text: 'You gave me the cheat.', focus: me(s) },
    { who: 'The Administrator', text: 'That was an intern. PATCH 1.0.3: REMOVE PLAYER.', focus: adm },
  ]);
  adm.invulnerable = false;
  s.objective('The Administrator\nPatch phases at 66% and 33%: clear the moderators and guards to break the seal');
  s.bossBar(adm);
  await sealPhases(s, adm, [
    { at: 0.66, line: 'PATCH 1.0.3a! Moderators, moderate him!', adds: () => ring(s, 'moderator', 6) },
    { at: 0.33, line: 'PATCH 1.0.3b! Daevas, roll him back!', adds: () => ring(s, 'daeva', 3, 9 * M) },
  ]);
  await s.until(() => !adm.alive);
  await s.cleared();
  if (!run.flags.diedB3 && !run.flags.charmB3) award('wontFix');
  await s.beat(1.5);
  await s.cut([
    { who: 'The Administrator', text: '...Ticket closed. Resolution: won\'t fix.', focus: me(s) },
    { who: 'Jin', text: '(Working as intended.)' },
  ]);
  s.removeNpc(cel); s.removeNpc(brax); s.removeNpc(vos);
  await s.wait(1);
}

// ---------------------------------------------------------------- Hunting Grounds (farming)

const HUNT_LINES = [
  '(Grinding. The oldest cheat in the book, and it is in every book.)',
  '(Another wave. My trigger finger is filing for overtime.)',
  '(Every kill makes the next act easier. Every kill also makes me smell worse.)',
];

export async function huntScript(s: ActScene): Promise<void> {
  const mob = HUNT_MOBS[s.act] ?? HUNT_MOBS[1];
  const total = Math.max(1, huntWaves(s.act));
  await s.chapter('HUNTING GROUNDS', `${s.arena.name}: ${total} waves. Leave any time with L or the LEAVE button.`);
  let wave = 0;
  let done = false;
  const status = async () => {
    while (!done) {
      s.objective(`HUNTING GROUNDS   wave ${wave} / ${total}   kills ${s.huntKills}   +${s.huntCredits.toLocaleString()} cr\nLeave any time: L or the LEAVE button`);
      await s.wait(0.5);
    }
  };
  void status();
  while (wave < total) {
    wave += 1;
    const n = Math.min(HUNT.waveCap, HUNT.baseWave + HUNT.wavePlus * (wave - 1));
    const hp = 1 + HUNT.hpScalePerWave * (wave - 1);
    const jobs = [s.streamMix(mob.base, n, 4, hp)];
    if (wave % HUNT.eliteEvery === 0) jobs.push(s.streamMix(mob.elite, Math.ceil(wave / HUNT.eliteEvery) * 2, 1, hp));
    await Promise.all(jobs);
    await s.cleared();
    if (wave === 10) award('farmer');
    if (wave % 3 === 0 && wave < total) s.say('Jin', HUNT_LINES[(wave / 3 - 1) % HUNT_LINES.length], 3);
    if (wave < total) await s.wait(HUNT.restBetween);
  }
  done = true;
  award('overtime');
  s.objective(`HUNTING GROUNDS CLEARED   ${total} / ${total} waves   kills ${s.huntKills}   +${s.huntCredits.toLocaleString()} cr`);
  await s.cut([{ who: 'Jin', text: '(That is every wave this place has. The grounds are empty. My trigger finger wants a holiday.)' }]);
  await s.wait(1);
  await s.until(() => !run.pendingWheel.length && !s.scene.isActive('Wheel'));
}

export const ACT_SCRIPTS: Record<number, (s: ActScene) => Promise<void>> = { 1: act1, 2: act2, 3: act3, 4: act4, 5: act5, 6: act6, 7: act7, 8: act8, 9: act9, 10: act10, 11: act11, 12: act12 };
