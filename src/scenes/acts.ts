// The five act scripts. Each drives the ActScene through its script API.
import { M, STORM, TRIAL1 } from '../config/balance';
import { TRIAL3_ANSWERS, TRIAL3_CORRECT, TRIAL3_QUESTION, TRIAL3_WRONG } from '../config/script';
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

async function act1(s: ActScene): Promise<void> {
  const skeeve = s.npc('Foreman Skeeve', 260, 500, 'chars/thug');
  const wang = s.npc('Old Wang', 300, 700, 'chars/hero_alt');
  s.objective('Clear the Goblin Sewer\nThe Rusty Pump overheats: stand in green sewage to cool it fast');
  await s.wait(1.2);
  for (let i = 0; i < 3; i++) s.spawn('goblin', 760, 520 + i * 70);
  s.say('Foreman Skeeve', 'Three goblins! RUN!', 2.5);
  skeeve.tx = 30; skeeve.ty = 300; skeeve.speed = 7 * M;
  wang.label.setText('Old Wang (frozen in fear)');
  await s.wait(1.6);
  s.removeNpc(skeeve);
  await s.cleared();
  s.say('Old Wang', 'Y-you... you killed them? With five shells?', 2.5);
  wang.label.setText('Old Wang'); wang.tx = 30; wang.ty = 900;
  await s.wait(2);
  s.removeNpc(wang);
  s.objective('Deeper tunnels: wave 2 of 3');
  await Promise.all([s.stream('goblin', 22, 3), s.stream('goblinWarrior', 3, 0.4)]);
  await s.cleared();
  s.objective('Deeper tunnels: wave 3 of 3');
  await Promise.all([s.stream('goblin', 30, 4), s.stream('goblinWarrior', 6, 0.6)]);
  await s.cleared();
  s.objective('The Goblin Commander');
  const boss = s.spawn('goblinCommander', 1850, 600);
  s.bossBar(boss);
  s.say('Goblin Commander', 'PUNY HUMAN! I am COMMANDER GRUKK of the West Sewer! Bow, and I shall eat you QUICKLY!', 4);
  await s.wait(4.2);
  s.say('Jin', '...That was the intro speech? Okay.');
  await s.until(() => !boss.alive);
  s.say('Jin', 'Magic core: 15,000 credits. Goblin dental plan: cancelled.');
  await s.cleared();
  run.ensureLevel(4);
  await s.wait(2);
}

async function act2(s: ActScene): Promise<void> {
  let phase = 'Survive the entrance swarm';
  let done = false;
  const clock = async () => {
    while (!done) {
      const left = Math.max(1, 4 * 3600 - s.t * 45);
      const h = Math.floor(left / 3600); const m = Math.floor((left % 3600) / 60); const sec = Math.floor(left % 60);
      s.objective(`NEWCOMER EXAM   clock ${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}\n${phase}`);
      await s.wait(0.25);
    }
  };
  void clock();
  s.say('Jin', '(Hundreds of spiders at the entrance. The density is rigged. Cute.)');
  await Promise.all([s.stream('worker', 60, 6), s.stream('spinner', 8, 0.5), s.stream('poison', 6, 0.4)]);
  await s.cleared();
  s.say('Chen Hao', 'He... cleared the whole entrance alone?! We were about to die!', 3);
  await s.wait(2);

  // The Spider General: the rival squad has been chipping it for ten minutes.
  run.ensureLevel(6);
  phase = 'STEAL the Spider General: when it is under 35%, hit the glowing VITAL SPOT (30% rule)';
  const gen = s.spawn('general', 1600, 700);
  gen.hp = gen.maxHp * 0.6;
  gen.rivalFight = true;
  s.bossBar(gen);
  const rivals = [
    s.npc('Brax Tolle', 1500, 560, 'chars/bodyguard_alt'),
    s.npc('Tank (C-rank gear)', 1700, 560, 'chars/bodyguard'),
    s.npc('Healer', 1600, 860, 'chars/elite_alt'),
  ];
  rivals.forEach((n) => { n.orbit = gen; });
  s.say('Brax Tolle', 'Ten minutes on this thing. Stay back, F-rank. It\'s MINE.', 3.5);
  let stolen = false;
  const off = bus.on('steal', () => { stolen = true; });
  while (gen.alive) {
    await s.wait(0.25);
    if (!gen.alive) break;
    gen.hp -= 0.25 * 55;
    if (gen.hp <= 0) s.killEnemy(gen, false, true);
  }
  off();
  if (stolen) {
    s.say('Jin', 'Participation trophy. You can keep the corpse.', 3);
    await s.wait(3);
    s.say('Brax Tolle', 'THAT WAS MY KILL! ...Twins. Deal with him. Quietly.', 3.5);
  } else if (gen.hp <= 0 && run.score.steals === 0) {
    s.say('Brax Tolle', 'Ha! Mine. Know your place, trash.', 3);
    await s.wait(3);
    s.say('Jin', '(Fine. He\'ll send assassins anyway. I\'ll farm those.)', 3);
  }
  rivals.forEach((n) => { n.orbit = undefined; n.tx = 2380; n.ty = 700; });
  await s.wait(3);
  rivals.forEach((n) => s.removeNpc(n));

  // Twin shadow assassins.
  run.ensureLevel(7);
  phase = 'Twin Shadow Assassins: they are invisible unless inside your perception ring';
  s.say('Jin', '(Two heartbeats, coming fast. Stealth Rush is loud if you can hear blood.)', 3.5);
  const [ax, ay] = s.ringPoint(s.px, s.py, 7 * M);
  s.spawn('twin', ax, ay);
  const [bx, by] = s.ringPoint(s.px, s.py, 7 * M);
  s.spawn('twin', bx, by);
  await s.stream('spiderling', 14, 1.2);
  await s.cleared();
  s.say('Jin', '(Radio: "Report, twins!" ...I let it ring.)', 3);

  // The Queen.
  run.ensureLevel(9);
  phase = 'Kill the Spider Queen (Ballistic Warp: bullets pass through pillars)';
  const queen = s.spawn('queen', 2250, 700);
  s.bossBar(queen);
  s.say('Celeste (radio)', 'Brax, darling, burn the potions! Get me the Queen first kill and I\'ll be your girlfriend!', 4);
  await s.wait(4);
  s.say('Jin', '(I\'m already here. A hundred metres is basically point-blank now.)', 3.5);
  await s.until(() => !queen.alive);
  s.say('Jin', 'Spatial storage bracelet. A pocket dimension. For loot. Finally, a bag.', 3.5);
  phase = 'Mop up';
  await s.cleared();
  done = true;
  run.ensureLevel(10);
  await s.wait(2);
}

async function act3(s: ActScene): Promise<void> {
  run.ensureLevel(10);
  s.objective('Buffer Zone Factory: Iron Tiger\'s gang AND the Night Crows\nShoot red barrels');
  for (const y of [300, 700, 1100]) s.spawn('thug', 2250, y);
  s.say('Jin', run.owned.includes('longwind') ? '(Three scouts. Longwind time. Scroll or press a number to switch.)' : '(Three scouts, far away. Range +lots. Fine.)', 3.5);
  await s.cleared();
  s.say('Iron Tiger', 'That\'s the brat who took Skeeve\'s hand! GET HIM!', 3);
  const tigerSpawn = (async () => { await s.wait(6); return s.spawn('tiger', 2200, 700); })();
  await s.stream('thug', 15, 1.4);
  const tiger = await tigerSpawn;
  s.bossBar(tiger);
  await s.until(() => !tiger.alive);
  await s.cleared();
  s.say('Jin', '(Two A-ranks at fifty metres. They think they\'re hidden. They\'re breathing very loudly.)', 4);
  await s.wait(2);
  s.objective('The Night Crows: Ghost Hand (fake clones have no heartbeat) and Blood Raven');
  const gh = s.spawn('ghostHand', 1800, 400);
  const raven = s.spawn('bloodRaven', 1800, 1000);
  s.bossBar(gh);
  s.say('Ghost Hand', 'Shadow Clone. Which of us is real, little gunner?', 3);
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
  if (raven.alive) s.bossBar(raven);
  s.say('Blood Raven', 'GHOST HAND! ...BLOODTHIRST FRENZY!', 3);
  await s.until(() => !raven.alive);
  await s.cleared();
  await s.wait(2);
}

async function act4(s: ActScene): Promise<void> {
  run.ensureLevel(10);
  if (run.barrier.layers < 40) run.barrier.add(40 - run.barrier.layers);
  s.say('Jin', '(The storm eats 2 to 5 barrier layers a second. Each kill gives one back. So: kill faster than the weather.)', 5);
  s.startStorm();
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
  run.ensureLevel(12);
  for (const e of [...s.enemies]) if (e.alive) s.killEnemy(e, false);
  s.objective('The Eye of the Storm');
  s.say('Jin', '(Silence. The first person in a century to reach the eye. I should have brought snacks.)', 4);
  await s.wait(3);
}

async function act5(s: ActScene): Promise<void> {
  // Trial 1: Heart of the Bullet.
  s.say('Monument', 'TRIAL ONE: HEART OF THE BULLET. YOUR PASSIVES ARE SEALED.', 3.5);
  run.passives.sealed = true;
  s.forcedWeapon = 'nova';
  let passed = false;
  while (!passed) {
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
      s.say('Monument', `${hits} OF ${TRIAL1.targets}. GRANTED: INSTINCTIVE SHOT.`, 3.5);
    } else {
      s.say('Monument', 'INSUFFICIENT. AGAIN. (The monument is patient. It has had 3,000 years of practice.)', 3.5);
      await s.wait(2.5);
    }
  }
  run.passives.sealed = false;
  s.forcedWeapon = null;
  await s.wait(2.5);

  // Trial 2: Soul of Slaughter.
  s.objective('TRIAL 2: Soul of Slaughter. Defeat the Lord Ancient Bone Guardian (Lv 50)');
  const guardian = s.spawn('guardian', 1600, 650);
  s.bossBar(guardian);
  s.say('Jin', '(Level 50, Grandmaster tier. It still has a "shoot here" sticker.)', 3.5);
  const t0 = s.t;
  await s.until(() => !guardian.alive);
  s.say('Monument', `${Math.round(s.t - t0)} SECONDS. ...GRANTED: SOUL OF SLAUGHTER.`, 3.5);
  await s.cleared();
  await s.wait(2.5);

  // Trial 3: the question.
  s.objective('TRIAL 3: The Final Question');
  let note: string | undefined;
  for (;;) {
    const pick = await s.ask(TRIAL3_QUESTION, note, TRIAL3_ANSWERS);
    if (pick === TRIAL3_CORRECT) break;
    note = TRIAL3_WRONG[pick];
  }
  s.say('Jin', 'The will of the one who holds it. A gun that refuses to miss is just a promise with a trigger.', 4.5);
  await s.wait(3);
  run.spiritGunner = true;
  run.progression.cap = 60;
  const ni = run.owned.indexOf('nova');
  if (ni >= 0) run.owned[ni] = 'silver'; else run.owned.push('silver');
  run.weapon = 'silver';
  s.flashBanner('F-RANK SHATTERS  ->  SPIRIT GUNNER', 'Level cap 60. Instinctive Shot: aim snaps to targets. Nova evolves into SILVER SOUL.');
  s.say('SYSTEM', 'DING! Class evolved: Spirit Gunner (Unique Inheritance). Silver Soul acquired.', 4);
  await s.wait(4.5);

  // Finale.
  s.objective('The Showdown');
  s.say('Uncle Harlow', 'There he is! Elites, KILL HIM and take the treasure!', 3);
  for (let i = 0; i < 12; i++) s.spawn('elite');
  await s.cleared();
  const warden = s.spawn('warden', 1700, 650);
  const uncle = s.spawn('uncle', 1900, 650);
  uncle.invulnerable = true;
  const guards = [s.spawn('bodyguard', 1820, 590), s.spawn('bodyguard', 1820, 710)];
  warden.invulnerable = true;
  s.bossBar(warden);
  s.say('Grave Warden', 'Hold. Jin Rowe. Join the Night Crows. You will be my vice leader.', 4);
  await s.wait(4);
  s.say('Jin', 'If you can beat me, I\'ll consider joining. Not as vice leader. As the leader.', 4);
  await s.wait(3);
  warden.invulnerable = false;
  const crows = [0, 1, 2, 3].map(() => { const [x, y] = s.ringPoint(s.px, s.py, 8 * M); return s.spawn('crow', x, y); });
  s.say('Uncle Harlow', '*hides behind his bodyguards, exactly like ten years ago*', 3.5);
  await s.until(() => !warden.alive && crows.every((c) => !c.alive) && guards.every((g) => !g.alive));
  s.say('Jin', '(Night Crows: under new management.)', 3);
  await s.wait(3);
}

export const ACT_SCRIPTS: Record<number, (s: ActScene) => Promise<void>> = { 1: act1, 2: act2, 3: act3, 4: act4, 5: act5 };
