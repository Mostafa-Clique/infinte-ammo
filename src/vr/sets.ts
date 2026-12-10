// The places of Book One, built from primitives. Stations are where the player stands, facing -z.
import * as THREE from 'three';
import { box, ball, cone, cyl, figure, mat } from './build';

export interface Note { obj: THREE.Object3D; title: string; text: string }
export interface SetInfo {
  group: THREE.Group;
  stations: THREE.Vector3[];
  actors: Record<string, THREE.Object3D>;
  notes: Note[];
  barrels: THREE.Object3D[];
  /** Lights and effects that travel with the player: placed at station + userData.offset. */
  followers: THREE.Object3D[];
  bg: number;
  fog: [number, number];
  /** Narrower spawn arc for tunnels. */
  arc?: number;
  sound: { drone: number; wind: number; cutoff: number };
  tick(t: number, dt: number): void;
}

const st = (x: number, z: number) => new THREE.Vector3(x, 0, z);

function base(bg: number, fog: [number, number], floor: number, size = 120): SetInfo {
  const group = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat(floor, { rough: 1 }));
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);
  return { group, stations: [st(0, 0)], actors: {}, notes: [], barrels: [], followers: [], bg, fog, sound: { drone: 55, wind: 0.1, cutoff: 400 }, tick: () => {} };
}

function light(g: THREE.Group, color: number, intensity: number, x: number, y: number, z: number, dist = 18): THREE.PointLight {
  const l = new THREE.PointLight(color, intensity, dist, 1.4);
  l.position.set(x, y, z);
  g.add(l);
  return l;
}

/** A light that stays near the player (sets keep at most two point lights, for headsets). */
function follower(s: SetInfo, color: number, intensity: number, ox: number, oy: number, oz: number, dist = 18): THREE.PointLight {
  const l = light(s.group, color, intensity, ox, oy, oz, dist);
  l.userData.offset = new THREE.Vector3(ox, oy, oz);
  s.followers.push(l);
  return l;
}

/** A glowing thing worth pointing at. */
function note(s: SetInfo, obj: THREE.Object3D, title: string, text: string): void {
  const glow = ball(0.06, 0xffe9a0, 0, 0, 0, { emissive: 0xffd060 });
  glow.name = 'noteGlow';
  const bb = new THREE.Box3().setFromObject(obj);
  glow.position.set((bb.min.x + bb.max.x) / 2 - obj.position.x, bb.max.y - obj.position.y + 0.2, (bb.min.z + bb.max.z) / 2 - obj.position.z);
  obj.add(glow);
  s.group.add(obj);
  s.notes.push({ obj, title, text });
}

function actor(s: SetInfo, name: string, fig: THREE.Object3D, x: number, z: number, faceTo = new THREE.Vector3(0, 0, 0)): void {
  fig.position.set(x, 0, z);
  fig.rotation.order = 'YXZ';
  fig.lookAt(faceTo.x, 0, faceTo.z);
  fig.name = name;
  s.group.add(fig);
  s.actors[name] = fig;
}

function mansion(night: boolean): SetInfo {
  const s = base(night ? 0x05060c : 0x120c10, night ? [4, 22] : [6, 28], 0x3a2418, 40);
  const g = s.group;
  const wall = night ? 0x1c1a2a : 0x3a1a1e;
  g.add(box(16, 5, 0.3, wall, 0, 2.5, -7), box(0.3, 5, 16, wall, -8, 2.5, 0), box(0.3, 5, 16, wall, 8, 2.5, 0), box(16, 5, 0.3, wall, 0, 2.5, 7));
  g.add(box(16, 0.3, 16, 0x1a1010, 0, 5, 0));
  // Rug, table, chandelier, windows.
  g.add(box(4, 0.02, 7, 0x6a1820, 0, 0.01, -1));
  g.add(box(3.2, 0.08, 1.2, 0x2a1408, 0, 0.8, -4.2), box(0.1, 0.8, 0.1, 0x2a1408, -1.5, 0.4, -4.7), box(0.1, 0.8, 0.1, 0x2a1408, 1.5, 0.4, -4.7),
    box(0.1, 0.8, 0.1, 0x2a1408, -1.5, 0.4, -3.7), box(0.1, 0.8, 0.1, 0x2a1408, 1.5, 0.4, -3.7));
  const chand = new THREE.Group();
  chand.add(cyl(0.02, 0.02, 1.2, 0xc8a040, 0, 0.6, 0), cyl(0.6, 0.3, 0.15, 0xc8a040, 0, 0, 0, 12, { metal: 0.8, rough: 0.3 }));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; chand.add(ball(0.05, 0xffe0a0, Math.cos(a) * 0.55, 0.12, Math.sin(a) * 0.55, { emissive: 0xffb040 })); }
  chand.position.set(0, 3.8, -1.5);
  g.add(chand);
  const warm = light(g, night ? 0x6070c0 : 0xffb060, night ? 6 : 14, 0, 3.6, -1.5, 14);
  for (const x of [-5, -1.6, 1.6, 5]) g.add(box(1.2, 2.2, 0.05, night ? 0x2a3a70 : 0x8090b0, x, 2.6, -6.83, { emissive: night ? 0x101a40 : 0x202838 }));
  g.add(new THREE.AmbientLight(night ? 0x303860 : 0x604040, night ? 1.2 : 1.6));
  // Portrait.
  const frame = new THREE.Group();
  frame.add(box(1.6, 1.2, 0.08, 0xc8a040, 0, 0, 0, { metal: 0.7, rough: 0.35 }), box(1.4, 1.0, 0.02, 0x30282a, 0, 0, 0.05));
  frame.add(ball(0.13, 0xd8b090, -0.4, 0.05, 0.07), ball(0.12, 0xd8b090, 0, 0.08, 0.07), ball(0.11, 0xf0d0a0, 0.4, 0.02, 0.07));
  frame.position.set(-7.8, 2.6, -2.5); frame.rotation.y = Math.PI / 2;
  note(s, frame, 'Family portrait', 'Uncle Harlow, Aunt Vera and Celeste, the S-rank. "Ten years we fed you, Jin. This family is not a charity."');
  if (!night) {
    actor(s, 'Uncle Harlow', figure(0x302030, 0xd0a080, { hat: 0x181018 }), -1.4, -3.2, st(0, 1.5));
    actor(s, 'Aunt Vera', figure(0x6a2040, 0xe0b898, { hair: 0x2a1a10 }), 0.2, -3.4, st(0, 1.5));
    actor(s, 'Celeste', figure(0xe8e0f0, 0xf0d0a8, { hair: 0xe8c860, scale: 0.92 }), 1.6, -2.6, st(0, 1.5));
    const env = box(0.25, 0.02, 0.14, 0xe8dcc0, 0.4, 0.01, 0.6);
    note(s, env, '2,000 credits', 'An envelope with 2,000 credits. Jin leaves it on the floor. Pride is the only thing he owns that isn\'t on sale.');
  } else {
    actor(s, 'Uncle Harlow', figure(0x302030, 0xd0a080, { hat: 0x181018 }), -0.8, -3.6, st(0, 1.5));
    actor(s, 'Iron Tiger', figure(0xa05010, 0xc09070, { scale: 1.2 }), 1.2, -2.6, st(0, 1.5));
    const cigar = cyl(0.015, 0.015, 0.12, 0x6a4020, -0.4, 0.86, -4.0);
    cigar.rotation.z = Math.PI / 2;
    note(s, cigar, 'Uncle Harlow\'s cigar', '"He has a treasure. I know it. Hire the Night Crows. Alive. Make him talk."');
  }
  s.stations = [st(0, 1.5)];
  let tt = 0;
  s.tick = (t) => { tt = t; warm.intensity = (night ? 6 : 14) * (0.92 + 0.08 * Math.sin(tt * 7) * Math.sin(tt * 2.3)); };
  s.sound = { drone: night ? 49 : 65, wind: 0.04, cutoff: 300 };
  return s;
}

function sewer(): SetInfo {
  const s = base(0x030805, [3, 24], 0x1c2418, 30);
  const g = s.group;
  s.group.children[0].visible = false;
  const len = 60;
  // Walkways, channel, arched ceiling.
  g.add(box(2.6, 0.4, len, 0x3a3f34, 1.9, 0.0, -len / 2 + 6), box(2.6, 0.4, len, 0x3a3f34, -1.9, 0.0, -len / 2 + 6));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1.2, len), new THREE.MeshStandardMaterial({ color: 0x3a8a20, emissive: 0x153a08, roughness: 0.2, metalness: 0.3 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -0.1, -len / 2 + 6);
  g.add(water);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, len, 18, 1, true), mat(0x2a3026, { side: THREE.BackSide }));
  arch.rotation.x = Math.PI / 2; arch.position.set(0, 1.2, -len / 2 + 6);
  g.add(arch);
  g.add(box(0.3, 3, len, 0x2a3026, 3.3, 1.5, -len / 2 + 6), box(0.3, 3, len, 0x2a3026, -3.3, 1.5, -len / 2 + 6));
  // Pipes and lamps.
  const pipe = cyl(0.12, 0.12, len, 0x4a5a3a, 2.9, 2.5, -len / 2 + 6, 8, { metal: 0.5 });
  pipe.rotation.x = Math.PI / 2;
  g.add(pipe);
  for (let z = 2, i = 0; z > -len + 6; z -= 8, i++) g.add(box(0.2, 0.3, 0.2, 0xb0ff80, i % 2 ? 3.1 : -3.1, 2.4, z, { emissive: 0x80d040 }));
  const lamps = [follower(s, 0x9aff70, 6, -1.5, 2.6, -3, 12), follower(s, 0x9aff70, 5, -1.5, 2.6, -12, 12)];
  g.add(new THREE.AmbientLight(0x304028, 1.9));
  s.stations = [st(1.5, 0), st(1.5, -14), st(1.5, -28), st(1.5, -40)];
  s.arc = 0.06;
  actor(s, 'Foreman Skeeve', figure(0x5a6a3a, 0xc09070, { hat: 0xd0b020 }), 2.2, -2.6, st(1.5, 0));
  actor(s, 'Old Wang', figure(0x6a5a4a, 0xc8a080, { hair: 0xb0b0b0, scale: 0.95 }), 2.4, -15.8, st(1.5, -14));
  const poster = box(0.7, 1.0, 0.02, 0xd8d0a0, 3.14, 1.6, -1, { emissive: 0x202010 });
  poster.rotation.y = -Math.PI / 2;
  note(s, poster, 'Job ad', '"Goblin Sewer Cleaners. 5,000 guaranteed." Guaranteed is doing a lot of work.');
  const crate = new THREE.Group();
  crate.add(box(0.7, 0.4, 0.5, 0x5a4020, 0, 0.4, 0), box(0.9, 0.06, 0.08, 0x2a2a2a, 0, 0.63, 0, { metal: 0.7 }));
  for (let i = 0; i < 5; i++) crate.add(cyl(0.025, 0.025, 0.08, 0xc03020, -0.2 + i * 0.1, 0.64, 0.15));
  crate.position.set(0.8, 0, -1.2);
  note(s, crate, 'Company shotgun', 'One shotgun. Five shells. "Don\'t waste them, they cost more than you."');
  const core = ball(0.18, 0x60e0ff, 2.2, 0.35, -42.5, { emissive: 0x2090c0 });
  note(s, core, 'Magic core', 'Commander Grukk\'s magic core: 15,000 credits. Goblin dental plan: cancelled.');
  const drips: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const d = ball(0.025, 0x90ff70, (Math.random() - 0.5) * 5, 3, -Math.random() * 50, { emissive: 0x204010 }); drips.push(d); g.add(d); }
  s.tick = (t, dt) => {
    (water.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.8 + 0.2 * Math.sin(t * 1.3);
    for (const d of drips) { d.position.y -= dt * 3; if (d.position.y < 0) d.position.y = 3.2; }
    lamps.forEach((l, i) => { l.intensity = 5 + Math.sin(t * 3 + i) * 0.4; });
  };
  s.sound = { drone: 41, wind: 0.08, cutoff: 600 };
  return s;
}

function nest(): SetInfo {
  const s = base(0x0a040e, [6, 40], 0x1e1226, 140);
  const g = s.group;
  g.add(new THREE.AmbientLight(0x503060, 1.6));
  const rocks = 0x4a3a52;
  for (let i = 0; i < 40; i++) {
    const x = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 20); const z = 8 - Math.random() * 70;
    const r = cone(0.8 + Math.random() * 1.4, 3 + Math.random() * 7, rocks, x, 0, z);
    r.position.y = (r.geometry as THREE.ConeGeometry).parameters.height / 2;
    g.add(r);
  }
  // Webs: pale line fans between rock spires.
  const pts: number[] = [];
  for (let i = 0; i < 26; i++) {
    const cx = (Math.random() - 0.5) * 30; const cz = -Math.random() * 60; const cy = 3 + Math.random() * 5;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; pts.push(cx, cy, cz, cx + Math.cos(a) * 2.5, cy + Math.sin(a) * 2.5, cz); }
  }
  const webs = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
    new THREE.LineBasicMaterial({ color: 0xc8b8d8, transparent: true, opacity: 0.35 }));
  g.add(webs);
  const eggs: THREE.Mesh[] = [];
  for (let i = 0; i < 24; i++) {
    const e = ball(0.35 + Math.random() * 0.3, 0x9a60b0, (Math.random() - 0.5) * 24, 0.3, -Math.random() * 60, { emissive: 0x401850 });
    e.scale.y = 1.3; eggs.push(e); g.add(e);
  }
  // Exam floodlights and camera drones.
  for (const [x, z] of [[-10, -6], [10, -20], [-10, -34], [10, -46]]) {
    g.add(cyl(0.08, 0.08, 6, 0x777777, x, 3, z), box(0.8, 0.5, 0.4, 0xeeeeee, x, 6.1, z, { emissive: 0xffffff }));
  }
  follower(s, 0xfff0e0, 12, -6, 5.5, -6, 24);
  follower(s, 0xfff0e0, 10, 6, 5.5, -16, 24);
  g.add(new THREE.AmbientLight(0x402850, 0.6));
  const drones: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Group();
    d.add(box(0.4, 0.15, 0.4, 0x222222), ball(0.05, 0xff2020, 0, 0, 0.22, { emissive: 0xff0000 }));
    drones.push(d); g.add(d);
  }
  s.stations = [st(0, 0), st(0, -14), st(0, -28), st(0, -42)];
  actor(s, 'Celeste', figure(0xe8e0f0, 0xf0d0a8, { hair: 0xe8c860, scale: 0.92 }), -2.6, -3.4, st(0, 0));
  actor(s, 'Brax Tolle', figure(0x2050a0, 0xd0a080, { hair: 0x302010, scale: 1.1 }), 2.8, -3.8, st(0, 0));
  actor(s, 'Chen Hao', figure(0x40704a, 0xd8b090, { hair: 0x101010 }), -2.4, -17.2, st(0, -14));
  const board = new THREE.Group();
  board.add(box(3, 1.6, 0.1, 0x101018, 0, 4.2, 0, { emissive: 0x0a0a20 }), cyl(0.06, 0.06, 3.4, 0x666666, 0, 1.7, 0));
  board.position.set(4.6, 0, -6);
  board.lookAt(0, 0, 0);
  note(s, board, 'Exam leaderboard', 'Family squads on top: Tolle, Jiao, Harlow. Jin Rowe is entered as an individual. "Survive. Score. Impress the universities!"');
  const cam = box(0.35, 0.25, 0.3, 0x222222, -3.5, 1.9, -5);
  cam.add(cyl(0.08, 0.08, 0.2, 0x111111, 0, 0, 0.2));
  (cam.children[0] as THREE.Mesh).rotation.x = Math.PI / 2;
  cam.add(cyl(0.03, 0.03, 1.9, 0x555555, 0, -0.95, 0));
  note(s, cam, 'Exam camera', '"Four hours, one nest, every camera in the city watching!" Celeste is crying for them already.');
  const radio = box(0.08, 0.16, 0.04, 0x202020, 1.2, 0.08, -31.5);
  radio.rotation.x = -1.3;
  note(s, radio, 'A dropped radio', 'From the twins. It crackles: "Twins? Report. TWINS?" Jin lets it ring.');
  const bracelet = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 20), mat(0xc0a0ff, { emissive: 0x6040c0 }));
  bracelet.position.set(-1.4, 0.15, -45); bracelet.rotation.x = Math.PI / 2;
  note(s, bracelet, 'Spatial storage bracelet', 'Left where the Queen fell. A pocket dimension. For loot. Finally, a bag.');
  s.tick = (t) => {
    drones.forEach((d, i) => { const a = t * 0.25 + i * 1.6; d.position.set(Math.cos(a) * 7, 4.5 + Math.sin(t + i) * 0.4, -14 * i + Math.sin(a) * 5); d.lookAt(0, 1.6, d.position.z + 6); });
    eggs.forEach((e, i) => { e.scale.y = 1.3 + Math.sin(t * 1.5 + i) * 0.06; });
  };
  s.sound = { drone: 46, wind: 0.12, cutoff: 500 };
  return s;
}

function factory(): SetInfo {
  const s = base(0x0c0a08, [8, 45], 0x24221e, 140);
  const g = s.group;
  g.add(new THREE.AmbientLight(0x605040, 1.8));
  for (let z = 6; z > -60; z -= 8) {
    for (const x of [-9, 9]) g.add(box(0.5, 9, 0.5, 0x6a4a2a, x, 4.5, z, { metal: 0.5 }));
    g.add(box(18.5, 0.4, 0.4, 0x6a4a2a, 0, 9, z, { metal: 0.5 }));
  }
  for (let z = 0; z > -60; z -= 12) g.add(box(1.2, 0.15, 0.5, 0xffe0b0, 0, 7.4, z, { emissive: 0xffc080 }));
  follower(s, 0xffc080, 12, 0, 7, -4, 24);
  follower(s, 0xffc080, 10, 0, 7, -16, 24);
  g.add(new THREE.AmbientLight(0x504030, 0.6));
  for (let i = 0; i < 26; i++) {
    const x = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 6); const z = 4 - Math.random() * 62;
    const c = box(1.2, 1.2, 1.2, 0x5a4a30, x, 0.6, z); c.rotation.y = Math.random(); g.add(c);
  }
  // Conveyor on the left.
  g.add(box(1.4, 0.9, 50, 0x333333, -6.5, 0.45, -20, { metal: 0.6 }));
  // Red barrels ahead of each station.
  const barrelSpots: [number, number][] = [[-3, -8], [3.5, -11], [-4, -24], [2.5, -26], [5, -29], [-2.5, -31], [-4, -40], [4, -44]];
  for (const [x, z] of barrelSpots) {
    const b = new THREE.Group();
    b.add(cyl(0.35, 0.35, 0.95, 0xb02010, 0, 0.48, 0, 12, { emissive: 0x300400 }), cyl(0.36, 0.36, 0.06, 0x501008, 0, 0.3, 0), cyl(0.36, 0.36, 0.06, 0x501008, 0, 0.68, 0));
    b.position.set(x, 0, z);
    b.name = 'barrel';
    g.add(b); s.barrels.push(b);
  }
  s.stations = [st(0, 0), st(0, -16), st(0, -32)];
  const card = box(0.2, 0.01, 0.13, 0x101010, 1.2, 0.92, -33.5, { emissive: 0x303030 });
  g.add(box(0.6, 0.9, 0.6, 0x3a3a3a, 1.2, 0.45, -33.5));
  note(s, card, 'Ghost Hand\'s card', 'Left behind by Ghost Hand. Five million on it. Jin would send a thank-you note, but.');
  note(s, s.barrels[0], 'Red barrel', '"Fifteen boys, one factory full of red barrels. They chose the venue." Shoot one when they gather.');
  s.sound = { drone: 52, wind: 0.06, cutoff: 700 };
  return s;
}

function storm(eye: boolean): SetInfo {
  const s = base(eye ? 0x3a2a40 : 0x2a100a, eye ? [30, 160] : [2, 16], 0x5a3020, 300);
  const g = s.group;
  g.add(new THREE.HemisphereLight(eye ? 0xffc0a0 : 0xa04020, 0x201008, eye ? 2.2 : 1.5));
  const sun = new THREE.DirectionalLight(eye ? 0xffd0a0 : 0xff6030, eye ? 2 : 0.6);
  sun.position.set(-10, 20, -10); g.add(sun);
  for (let i = 0; i < 50; i++) {
    const d = ball(2 + Math.random() * 5, 0x6a3a24, (Math.random() - 0.5) * 120, -1.5, 10 - Math.random() * 140);
    d.scale.y = 0.35; g.add(d);
  }
  // Scattered bones.
  for (let i = 0; i < 60; i++) {
    const b = cyl(0.04, 0.05, 0.6 + Math.random() * 0.8, 0xe8dcc0, (Math.random() - 0.5) * 30, 0.05, -Math.random() * 70);
    b.rotation.z = Math.PI / 2; b.rotation.y = Math.random() * 3; g.add(b);
  }
  if (!eye) {
    const n = 500; const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 40; pos[i * 3 + 1] = Math.random() * 8; pos[i * 3 + 2] = (Math.random() - 0.5) * 40; }
    const pg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const flakes = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xf0e0c8, size: 0.07, transparent: true, opacity: 0.8 }));
    g.add(flakes);
    s.stations = [st(0, 0), st(0, -20), st(0, -40)];
    s.tick = (_t, dt) => {
      for (let i = 0; i < n; i++) {
        pos[i * 3] += dt * (3 + (i % 4)); pos[i * 3 + 1] += Math.sin(i + pos[i * 3] * 0.3) * dt * 0.5;
        if (pos[i * 3] > 20) pos[i * 3] -= 40;
        // Keep flakes out of the player's face.
        if (Math.abs(pos[i * 3]) < 1.5 && Math.abs(pos[i * 3 + 2]) < 1.5) pos[i * 3 + 2] += pos[i * 3 + 2] < 0 ? -3 : 3;
      }
      pg.attributes.position.needsUpdate = true;
    };
    // Keep the swirl around the player: the scene moves it with the player.
    flakes.userData.offset = new THREE.Vector3(0, 0, 0);
    s.followers.push(flakes);
    const pile = new THREE.Group();
    for (let i = 0; i < 7; i++) { const b = cyl(0.05, 0.06, 0.8, 0xe8dcc0, (Math.random() - 0.5) * 0.6, 0.1 + i * 0.05, (Math.random() - 0.5) * 0.6); b.rotation.set(Math.PI / 2, Math.random() * 3, 0); pile.add(b); }
    pile.add(ball(0.14, 0xe8dcc0, 0, 0.45, 0));
    pile.position.set(-1.6, 0, -3);
    note(s, pile, 'The Bone Storm', 'Survival rate: zero. A Night Crow spy is watching from the edge, ready to report Jin dead.');
    s.sound = { drone: 38, wind: 0.5, cutoff: 1200 };
  } else {
    // The temple in the eye: 15 m, stepped.
    for (let i = 0; i < 5; i++) g.add(box(16 - i * 3, 3, 16 - i * 3, 0x8a7a60, 0, 1.5 + i * 3, -34));
    g.add(box(1.6, 3, 0.2, 0x100808, 0, 1.5, -25.9));
    const mon = box(0.8, 3, 0.8, 0x405060, -5, 1.5, -18, { emissive: 0x203050 });
    note(s, mon, 'Monument', '"SEEKER. THREE TRIALS FOR THE INHERITANCE OF THE ANCIENT SPIRIT GUNNER." Standard terms and conditions.');
    actor(s, 'Monument', new THREE.Group(), -5, -18);
    actor(s, 'Night Crow Spy', figure(0x101014, 0x908070, { cloak: true }), 9, -7, st(0, 0));
    s.stations = [st(0, 0)];
    s.sound = { drone: 58, wind: 0.05, cutoff: 300 };
  }
  s.arc = 1.4;
  return s;
}

function temple(showdown: boolean): SetInfo {
  const s = base(showdown ? 0x06060c : 0x0e0c14, showdown ? [10, 50] : [8, 40], 0x4a4238, 120);
  const g = s.group;
  g.add(new THREE.HemisphereLight(0x8090c0, 0x201810, showdown ? 1.6 : 2.1));
  // Ring of pillars, braziers, the monument.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2; const x = Math.sin(a) * 15; const z = -8 + Math.cos(a) * 15;
    g.add(cyl(0.6, 0.7, 8, 0x8a7a60, x, 4, z), box(1.6, 0.5, 1.6, 0x7a6a50, x, 8.2, z));
  }
  const fires: THREE.PointLight[] = [];
  for (const [x, z] of [[-5, -3], [5, -3], [-5, -14], [5, -14]]) {
    g.add(cyl(0.35, 0.2, 1, 0x3a3028, x, 0.5, z), ball(0.25, 0xffa030, x, 1.15, z, { emissive: 0xff7010 }));
  }
  fires.push(light(g, 0xff9040, 8, -5, 1.6, -6, 16), light(g, 0xff9040, 8, 5, 1.6, -6, 16));
  const mon = box(1.2, 5, 1.2, 0x405060, 0, 2.5, -20, { emissive: 0x203858 });
  g.add(mon);
  actor(s, 'Monument', new THREE.Group(), 0, -20);
  s.stations = [st(0, 0)];
  if (showdown) {
    actor(s, 'Uncle Harlow', figure(0x302030, 0xd0a080, { hat: 0x181018 }), 0, -19, st(0, 0));
    actor(s, 'Association', figure(0x202838, 0xd0b090, { hat: 0x101018 }), -4, -3, st(0, 0));
    const map = box(0.3, 0.01, 0.22, 0xc8b080, 1.2, 0.8, -1.5);
    g.add(box(0.5, 0.8, 0.5, 0x5a4a3a, 1.2, 0.4, -1.5));
    note(s, map, 'The ruins map', 'Inheritance: claimed. Ruins map: still in Jin\'s pocket.');
  } else {
    const tablet = box(0.9, 0.6, 0.1, 0x6a6050, 3, 0.9, -6, { emissive: 0x101008 });
    g.add(box(0.2, 0.6, 0.2, 0x6a6050, 3, 0.3, -6));
    note(s, tablet, 'Worn inscription', 'THREE TRIALS FOR THE INHERITANCE OF THE ANCIENT SPIRIT GUNNER. FAIL, AND DIE.');
  }
  s.tick = (t) => {
    fires.forEach((f, i) => { f.intensity = 8 * (1 + Math.sin(t * 2.1 + i * 2) * 0.03 + Math.sin(t * 5.3 + i) * 0.02); });
    (mon.material as THREE.MeshStandardMaterial).emissiveIntensity = 1 + Math.sin(t * 0.8) * 0.4;
  };
  s.sound = { drone: showdown ? 44 : 61, wind: 0.07, cutoff: 350 };
  return s;
}

export const SETS: Record<string, () => SetInfo> = {
  mansion: () => mansion(false),
  mansionNight: () => mansion(true),
  sewer,
  nest,
  factory,
  storm: () => storm(false),
  eye: () => storm(true),
  temple: () => temple(false),
  showdown: () => temple(true),
};
