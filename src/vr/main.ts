// Infinite Ammo VR: Book One, a slow story edition. three.js + WebXR, with a mouse/touch fallback.
import * as THREE from 'three';
import { VR, VR_FOES } from '../config/balance';
import { StoryDirector, type Beat } from '../systems/StoryDirector';
import { Encounter, type Foe } from '../systems/Encounter';
import { CHAPTERS } from './chapters';
import { SETS, type SetInfo, type Note } from './sets';
import { foeMesh, vitalSticker } from './foes';
import { FONT, TextPlane, roundRect, wrap, box, cyl } from './build';
import { Sound, vrPrefs } from './audio';
import type { Mood } from '../config/music';
import type { AudioChannel } from '../systems/AudioPrefs';
import { PASSIVES } from '../systems/Passives';

type Mode = 'title' | 'busy' | 'card' | 'say' | 'choice' | 'look' | 'fight' | 'targets' | 'wheel' | 'ended';

const SAVE_KEY = 'infinite-ammo.vr';
const sound = new Sound();
sound.music.setMood('title');
const director = new StoryDirector(CHAPTERS);

// Scratch objects: the XR loop allocates as little as possible per frame.
const _head = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _v = new THREE.Vector3();
const _UP = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- renderer, rig, camera
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(0.5);
document.getElementById('stage')!.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x000000, 5, 30);
const rig = new THREE.Group();
scene.add(rig);
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 300);
camera.rotation.order = 'YXZ';
camera.position.set(0, VR.eyeHeight, 0);
rig.add(camera);

window.addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Fade veil around the head.
const veilMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 1, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false });
const veil = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), veilMat);
veil.renderOrder = 999;
camera.add(veil);
let veilTarget = 1;
// Hit feedback: a ring at the edge of view; the centre stays clear.
const edgeMat = new THREE.MeshBasicMaterial({ color: 0xc01010, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false });
const edge = new THREE.Mesh(new THREE.RingGeometry(1.1, 4, 32), edgeMat);
edge.position.z = -2; edge.renderOrder = 998; edge.visible = false;
camera.add(edge);
let flash = 0;
function edgeFlash(color: number, secs: number): void { edgeMat.color.setHex(color); flash = secs; }

// ---------------------------------------------------------------- the gun (screen: bottom right; VR: in each hand)
function gunMesh(): THREE.Group {
  const g = new THREE.Group();
  g.add(box(0.035, 0.05, 0.22, 0x2a2a30, 0, 0, -0.08, { metal: 0.7, rough: 0.35 }));
  const barrel = cyl(0.012, 0.012, 0.16, 0x18181c, 0, 0.012, -0.22, 8, { metal: 0.8, rough: 0.4 });
  barrel.rotation.x = Math.PI / 2; g.add(barrel);
  const grip = box(0.032, 0.11, 0.045, 0x5a3a20, 0, -0.06, 0.0); grip.rotation.x = 0.35; g.add(grip);
  const inf = new TextPlane(128, 64, 0.05);
  inf.ctx.fillStyle = '#f0c040'; inf.ctx.font = `bold 52px ${FONT}`; inf.ctx.textAlign = 'center'; inf.ctx.fillText('∞', 64, 52); inf.update();
  inf.mesh.position.set(0.019, 0.005, -0.06); inf.mesh.rotation.y = Math.PI / 2; inf.mesh.renderOrder = 1;
  g.add(inf.mesh);
  const muzzle = new THREE.Object3D(); muzzle.name = 'muzzle'; muzzle.position.set(0, 0.012, -0.31); g.add(muzzle);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  fl.name = 'flash'; fl.position.copy(muzzle.position);
  g.add(fl);
  return g;
}
const screenGun = gunMesh();
screenGun.position.set(0.2, -0.2, -0.45);
screenGun.rotation.y = 0.06;
camera.add(screenGun);

// ---------------------------------------------------------------- VR controllers
interface Hand {
  ctl: THREE.Group; ray: THREE.Line; dot: THREE.Mesh; gun: THREE.Group; source: XRInputSource | null;
  turnLatch: boolean; firing: boolean; buttonLatch: boolean; r: THREE.Ray;
}
const hands: Hand[] = [];
const rayMat = new THREE.LineBasicMaterial({ color: 0xf0c040, transparent: true, opacity: 0.6, depthTest: false, fog: false });
const dotMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0, depthTest: false, fog: false });
for (let i = 0; i < 2; i++) {
  const ctl = renderer.xr.getController(i);
  const ray = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]), rayMat);
  ray.scale.z = 5; ray.renderOrder = 20;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 6), dotMat);
  dot.renderOrder = 21; dot.visible = false;
  scene.add(dot);
  const gun = gunMesh();
  gun.position.set(0, -0.02, 0.06);
  ctl.add(ray, gun);
  ctl.visible = false;
  const hand: Hand = { ctl, ray, dot, gun, source: null, turnLatch: false, firing: false, buttonLatch: false, r: new THREE.Ray() };
  ctl.addEventListener('connected', (e) => {
    hand.source = (e as unknown as { data: XRInputSource }).data;
    ctl.visible = true;
    // Hand tracking: no gun in an empty hand, just the ray.
    gun.visible = !hand.source.hand;
  });
  ctl.addEventListener('disconnected', () => { hand.source = null; ctl.visible = false; dot.visible = false; hand.firing = false; });
  ctl.addEventListener('selectstart', () => {
    sound.unlock();
    rayFrom(ctl, hand.r);
    if (mode === 'fight' || mode === 'targets') hand.firing = true;
    select(hand.r, hand);
  });
  ctl.addEventListener('selectend', () => { hand.firing = false; });
  rig.add(ctl);
  hands.push(hand);
}
function pulse(hand: Hand | null, strength: number, ms: number): void {
  const act = hand?.source?.gamepad?.hapticActuators?.[0] as unknown as { pulse?: (a: number, d: number) => void } | undefined;
  try { act?.pulse?.(strength, ms); } catch { /* not supported */ }
}
function pulseAll(strength: number, ms: number): void { for (const h of hands) pulse(h, strength, ms); }

const raycaster = new THREE.Raycaster();
function rayFrom(obj: THREE.Object3D, out: THREE.Ray): THREE.Ray {
  out.origin.setFromMatrixPosition(obj.matrixWorld);
  out.direction.set(0, 0, -1).transformDirection(obj.matrixWorld);
  return out;
}
const screenRay = new THREE.Ray();
const _ndc = new THREE.Vector2();
function rayFromScreen(nx: number, ny: number): THREE.Ray {
  raycaster.setFromCamera(_ndc.set(nx, ny), camera);
  return screenRay.copy(raycaster.ray);
}

// ---------------------------------------------------------------- UI planes
const ui = new THREE.Group();
ui.rotation.order = 'YXZ';
scene.add(ui);
const panel = new TextPlane(1024, 400, 1.6);
const buttons = [0, 1, 2, 3].map(() => new TextPlane(1024, 104, 1.6));
const card = new TextPlane(1024, 320, 2.6);
const objective = new TextPlane(1024, 96, 3.4);
const tip = new TextPlane(1024, 320, 1.2);
const wheel = new TextPlane(1024, 1024, 1.2);
ui.add(panel.mesh, card.mesh, wheel.mesh, ...buttons.map((b) => b.mesh));
scene.add(objective.mesh, tip.mesh);
for (const p of [panel, card, objective, tip, wheel, ...buttons]) p.mesh.visible = false;
card.mesh.position.set(0, 0.6, -0.6);
const BUTTON_Y = (i: number) => -0.46 - i * 0.19;
buttons.forEach((b, i) => { b.mesh.position.set(0, BUTTON_Y(i), 0.02); b.mesh.userData.button = i; });
const wheelPointer = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 3), new THREE.MeshBasicMaterial({ color: 0xf0c040, depthTest: false, fog: false }));
wheelPointer.rotation.z = Math.PI; wheelPointer.position.set(0, 0.66, 0.02); wheelPointer.renderOrder = 12; wheelPointer.visible = false;
ui.add(wheelPointer);
const tipLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
  new THREE.LineBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.6, fog: false }));
tipLine.visible = false; tipLine.frustumCulled = false;
scene.add(tipLine);

// Speaker marker: a soft ring under whoever is talking.
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.025, 8, 32), new THREE.MeshBasicMaterial({ color: 0xf0c040, transparent: true, opacity: 0.8, fog: false }));
ring.rotation.x = Math.PI / 2; ring.visible = false;
scene.add(ring);

const SPEAKER_COLOURS: Record<string, string> = {
  Jin: '#7fd0ff', SYSTEM: '#f0c040', Monument: '#8ab8ff', Celeste: '#ffb0d8', 'Uncle Harlow': '#ff8a70',
};
const speakerColour = (who: string) => SPEAKER_COLOURS[who] ?? SPEAKER_COLOURS[who.split(' (')[0]] ?? '#e8d8a8';
const hint = () => (renderer.xr.isPresenting ? 'trigger to continue  ▶' : 'click, tap or Space  ▶');

/**
 * Put the UI group in front of the player: along the bearing to `toward` when given (the speaker),
 * below eye level and tilted up so faces stay visible. A negative drop raises it (choices).
 */
let lastPlace: [number, THREE.Vector3 | undefined, number] = [VR.panelDistance, undefined, VR.panelDrop];
function placeUI(dist = VR.panelDistance, toward?: THREE.Vector3, drop = VR.panelDrop): void {
  lastPlace = [dist, toward, drop];
  camera.getWorldPosition(_head);
  camera.getWorldDirection(_dir); _dir.y = 0;
  if (_dir.lengthSq() < 1e-4) _dir.set(0, 0, -1);
  _dir.normalize();
  if (toward) {
    _v.subVectors(toward, _head); _v.y = 0;
    // Follow the speaker only if they are within 50 degrees of where the player is looking.
    if (_v.lengthSq() > 0.01 && _v.normalize().dot(_dir) > Math.cos(THREE.MathUtils.degToRad(50))) _dir.copy(_v);
  }
  // A flat screen has a narrow view: keep panels nearer eye level there.
  const xr = renderer.xr.isPresenting;
  const d = drop > 0 && !xr ? drop * 0.55 : drop;
  ui.position.copy(_head).addScaledVector(_dir, dist);
  ui.position.y = _head.y - d;
  ui.rotation.set(d > 0 ? VR.panelTilt * (xr ? 1 : 0.5) : 0, Math.atan2(-_dir.x, -_dir.z), 0);
}

interface Typing { who: string; text: string; lines: string[]; total: number; shown: number; drawn: number; start: number; done: boolean; thought: boolean }
let typing: Typing = { who: '', text: '', lines: [], total: 0, shown: 0, drawn: -1, start: 0, done: true, thought: false };
const PANEL_W = 1024; const PANEL_H = 400;

function panelFont(thought: boolean): string { return `${thought ? 'italic ' : ''}38px ${FONT}`; }

function drawPanel(who: string, lines: string[], chars: number, complete: boolean, thought = false, footer?: string): void {
  const c = panel.ctx;
  panel.clear();
  if (thought) {
    c.fillStyle = 'rgba(6,10,18,0.62)'; roundRect(c, 4, 4, PANEL_W - 8, PANEL_H - 8, 40); c.fill();
  } else {
    c.fillStyle = 'rgba(8,8,16,0.86)'; roundRect(c, 4, 4, PANEL_W - 8, PANEL_H - 8, 26); c.fill();
    c.strokeStyle = 'rgba(240,192,64,0.7)'; c.lineWidth = 3; c.stroke();
  }
  let y = 80;
  if (who && !thought) { c.fillStyle = speakerColour(who); c.font = `bold 44px ${FONT}`; c.fillText(who, 40, 70); y = 132; }
  c.fillStyle = thought ? '#c8dcf0' : '#f4f0e8';
  c.font = panelFont(thought);
  let left = chars;
  for (const l of lines.slice(0, 6)) {
    if (left <= 0) break;
    c.fillText(l.slice(0, left), 40, y); left -= l.length + 1; y += 48;
  }
  if (complete || footer) {
    c.fillStyle = 'rgba(240,192,64,0.85)'; c.font = `28px ${FONT}`; c.textAlign = 'right';
    c.fillText(footer ?? hint(), PANEL_W - 36, PANEL_H - 28); c.textAlign = 'left';
  }
  panel.update();
}

function drawButton(i: number, label: string, hover: boolean): void {
  const b = buttons[i]; const c = b.ctx;
  b.clear();
  c.fillStyle = hover ? 'rgba(240,192,64,0.95)' : 'rgba(20,18,30,0.9)'; roundRect(c, 4, 4, 1016, 96, 20); c.fill();
  c.strokeStyle = 'rgba(240,192,64,0.8)'; c.lineWidth = 3; c.stroke();
  c.fillStyle = hover ? '#14121e' : '#f4f0e8'; c.textAlign = 'center';
  let size = 36;
  do { c.font = `${size}px ${FONT}`; size -= 2; } while (c.measureText(label).width > 960 && size > 20);
  c.fillText(label, 512, 64); c.textAlign = 'left';
  b.update();
  b.mesh.userData.label = label;
  b.mesh.userData.hover = hover;
}

function drawCard(title: string, sub: string): void {
  const c = card.ctx; card.clear();
  c.textAlign = 'center';
  c.fillStyle = '#f0c040'; c.font = `bold 96px ${FONT}`; c.fillText(title, 512, 130);
  c.fillStyle = '#f4f0e8'; c.font = `52px ${FONT}`; c.fillText(sub, 512, 220);
  c.fillStyle = 'rgba(240,192,64,0.6)'; c.fillRect(312, 250, 400, 3);
  c.textAlign = 'left';
  card.update();
}

let objectiveLabel = '';
function drawObjective(text: string): void {
  if (text === objectiveLabel) return;
  objectiveLabel = text;
  const c = objective.ctx; objective.clear();
  c.fillStyle = 'rgba(8,8,16,0.72)'; roundRect(c, 4, 4, 1016, 88, 18); c.fill();
  c.fillStyle = '#f0c040'; c.textAlign = 'center';
  let size = 44;
  do { c.font = `${size}px ${FONT}`; size -= 2; } while (c.measureText(text).width > 980 && size > 22);
  c.fillText(text, 512, 62); c.textAlign = 'left';
  objective.update();
}

function drawTip(n: Note): void {
  const c = tip.ctx; tip.clear();
  c.fillStyle = 'rgba(8,8,16,0.9)'; roundRect(c, 4, 4, 1016, 312, 22); c.fill();
  c.strokeStyle = 'rgba(255,224,150,0.8)'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#ffe9a0'; c.font = `bold 44px ${FONT}`; c.fillText(n.title, 36, 64);
  c.fillStyle = '#f4f0e8'; c.font = `36px ${FONT}`;
  let y = 120; for (const l of wrap(c, n.text, 950).slice(0, 5)) { c.fillText(l, 36, y); y += 46; }
  tip.update();
}

const WHEEL_NAMES: string[] = PASSIVES.map((p) => p.name);
function drawWheel(): void {
  const c = wheel.ctx; wheel.clear();
  const n = WHEEL_NAMES.length; const cx = 512; const cy = 512;
  for (let i = 0; i < n; i++) {
    const a0 = -Math.PI / 2 + ((i - 0.5) / n) * Math.PI * 2; const a1 = a0 + (Math.PI * 2) / n;
    c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 500, a0, a1); c.closePath();
    c.fillStyle = i === 0 ? '#6a4a10' : i % 2 ? '#1c1a2a' : '#26233a'; c.fill();
    c.strokeStyle = '#f0c040'; c.lineWidth = 3; c.stroke();
    c.save(); c.translate(cx, cy); c.rotate(-Math.PI / 2 + (i / n) * Math.PI * 2);
    c.fillStyle = '#f4f0e8'; c.font = `34px ${FONT}`; c.textAlign = 'right'; c.fillText(WHEEL_NAMES[i], 480, 12, 320); c.restore();
  }
  c.beginPath(); c.arc(cx, cy, 150, 0, Math.PI * 2); c.fillStyle = '#0d0d14'; c.fill(); c.strokeStyle = '#f0c040'; c.stroke();
  c.fillStyle = '#f0c040'; c.font = `bold 60px ${FONT}`; c.textAlign = 'center'; c.fillText('DRAW', cx, cy + 20); c.textAlign = 'left';
  wheel.update();
}

// ---------------------------------------------------------------- sets
let set: SetInfo | null = null;
let stationIndex = 0;
let seated = false;
/** A 'local' (eye-level) reference space has no floor: lift the world by eye height. */
let floorLift = 0;
const found = new Set<string>();

function loadSet(id: string): void {
  if (set) { scene.remove(set.group); disposeTree(set.group); }
  clearStandIns();
  const make = SETS[id];
  if (!make) throw new Error(`unknown set ${id}`);
  set = make();
  scene.add(set.group);
  scene.background = new THREE.Color(set.bg);
  const fog = scene.fog as THREE.Fog;
  fog.color.setHex(set.bg); fog.near = set.fog[0]; fog.far = set.fog[1];
  sound.ambience(set.sound.drone, set.sound.wind, set.sound.cutoff);
  moveTo(0);
  // Light counts change per place: compile shaders now, behind the black veil.
  renderer.compile(scene, camera);
}

function moveTo(i: number): void {
  if (!set) return;
  stationIndex = Math.min(i, set.stations.length - 1);
  const s = set.stations[stationIndex];
  if (renderer.xr.isPresenting) {
    // In a headset, keep the player's snap-turn yaw and put the head (not the play-space origin) on the station.
    _v.copy(camera.position).setY(0).applyAxisAngle(_UP, rig.rotation.y);
    rig.position.set(s.x - _v.x, floorLift + (seated ? VR.seatedLift : 0), s.z - _v.z);
  } else {
    rig.rotation.set(0, 0, 0);
    rig.position.set(s.x, 0, s.z);
    yaw = 0; pitch = 0;
  }
  for (const f of set.followers) f.position.copy(s).add(f.userData.offset as THREE.Vector3);
  for (const fig of Object.values(set.actors)) if (fig.children.length) fig.lookAt(s.x, 0, s.z);
  // Detail lights far from the player grow so they can be spotted.
  for (const n of set.notes) {
    const g = n.obj.getObjectByName('noteGlow');
    if (!g) continue;
    g.getWorldPosition(_v);
    g.userData.base = Math.max(1, _v.distanceTo(s) / 4) / (n.obj.scale.x || 1);
  }
  hideTip();
}

function disposeTree(o: THREE.Object3D): void {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    // Shared materials come from build.ts's cache; only free the ones an object owns.
    for (const q of mats) if (q.userData.own || !(q instanceof THREE.MeshLambertMaterial || q instanceof THREE.MeshStandardMaterial)) q.dispose();
  });
}

// ---------------------------------------------------------------- flow helpers
let mode: Mode = 'title';
let clockT = 0;
let inputLock = 0;
const wait = (s: number) => new Promise<void>((r) => { const end = clockT + s; const tick = () => (clockT >= end ? r() : setTimeout(tick, 30)); tick(); });
async function fade(to: number): Promise<void> {
  veilTarget = to;
  await wait(VR.fade);
}

function hidePanels(): void {
  for (const p of [panel, card, wheel, ...buttons]) p.mesh.visible = false;
  buttons.forEach((b, i) => { b.mesh.position.y = BUTTON_Y(i); });
  wheelPointer.visible = false;
  ring.visible = false;
  speaking = null;
}

let speaking: THREE.Object3D | null = null;
/** Where the speaker stands, if they are in the scene (or about to be). */
function speakerAt(who: string): THREE.Object3D | null {
  if (!set || who.includes('(radio)')) return null;
  return set.actors[who] ?? set.actors[who.split(' (')[0]] ?? standIns.get(who) ?? null;
}

function markSpeaker(who: string): THREE.Vector3 | undefined {
  ring.visible = false; speaking = null;
  const fig = speakerAt(who);
  if (!fig) return undefined;
  const p = fig.getWorldPosition(new THREE.Vector3());
  ring.position.set(p.x, 0.03, p.z);
  ring.scale.setScalar(Math.max(1, fig.scale.x));
  ring.visible = true;
  speaking = fig;
  return p.setY(1.5);
}

// Villains who talk before their fight: a stand-in where the fight will put them.
const FOE_SPEAKERS: Record<string, string> = {
  'Goblin Commander': 'goblinCommander', 'Iron Tiger': 'tiger', 'Ghost Hand': 'ghostHand', 'Blood Raven': 'bloodRaven',
  'Grave Warden': 'warden', 'Shadow Assassin': 'twin',
};
const standIns = new Map<string, THREE.Group>();
function stageStandIn(who: string): void {
  const kind = FOE_SPEAKERS[who];
  if (!kind || standIns.has(who) || !set || set.actors[who]) return;
  const fight = director.upcoming(12).find((b) => b.t === 'fight' && b.foes.some((f) => f.kind === kind && f.at)) as Extract<Beat, { t: 'fight' }> | undefined;
  if (!fight) return;
  const group = new THREE.Group();
  camera.getWorldPosition(_head);
  for (const sp of fight.foes.filter((f) => f.kind === kind && f.at)) {
    const g = foeMesh(kind, VR_FOES[kind as keyof typeof VR_FOES].scale);
    g.position.set(_head.x + sp.at![0], 0, _head.z + sp.at![1]);
    g.lookAt(_head.x, 0, _head.z);
    group.add(g);
  }
  scene.add(group);
  standIns.set(who, group.children[0] as THREE.Group);
  (group.children[0] as THREE.Group).userData.standIn = group;
}
function clearStandIns(): void {
  for (const first of standIns.values()) { const g = first.userData.standIn as THREE.Group; scene.remove(g); disposeTree(g); }
  standIns.clear();
}

let lastSavedChapter = -1;
interface Save { chapter: number; max: number; found?: string[] }
function readSave(): Save | null {
  try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) as Save : null; } catch { return null; }
}
function writeSave(patch: Partial<Save>): void {
  try {
    const prev = readSave() ?? { chapter: 0, max: 0 };
    const next = { ...prev, ...patch };
    next.max = Math.max(prev.max ?? 0, next.max ?? 0, next.chapter ?? 0);
    localStorage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch { /* private mode */ }
}
function saveProgress(): void {
  const ch = director.chapterIndex;
  if (ch === lastSavedChapter || ch < 0 || director.finished) return;
  lastSavedChapter = ch;
  writeSave({ chapter: ch });
}
/** Every gold detail in Book One, for the end tally. */
const ALL_NOTES = (() => {
  const titles = new Set<string>();
  for (const id of new Set(CHAPTERS.flatMap((c) => c.beats.flatMap((b) => (b.t === 'set' ? [b.set] : []))))) {
    const s = SETS[id]();
    for (const n of s.notes) titles.add(n.title);
    disposeTree(s.group);
  }
  return titles;
})();

let beatToken = 0;
async function runBeat(): Promise<void> {
  const token = ++beatToken;
  const b = director.beat;
  saveProgress();
  hidePanels();
  hideTip();
  if (!b) { showEnd(); return; }
  mode = 'busy';
  sound.voices.stop();
  sound.music.setMood(moodFor(b));
  // Fetch the recordings of this line and the next few ahead of time.
  sound.voices.prefetch([b, ...director.upcoming(8)].filter((x): x is Extract<Beat, { t: 'say' }> => x.t === 'say'));
  const stale = () => token !== beatToken;
  switch (b.t) {
    case 'set':
      await fade(1); if (stale()) return;
      clearFight();
      loadSet(b.set);
      await wait(0.3); if (stale()) return;
      await fade(0); if (stale()) return;
      director.next(); void runBeat(); return;
    case 'go':
      await wait(0.6); if (stale()) return;
      await fade(1); if (stale()) return;
      clearStandIns();
      moveTo(b.station);
      await wait(0.4); if (stale()) return;
      await fade(0); if (stale()) return;
      await wait(0.8); if (stale()) return;
      director.next(); void runBeat(); return;
    case 'chapter':
      placeUI(4, undefined, 0); card.mesh.visible = true; drawCard(b.title, b.sub); card.material.opacity = 0; sound.chapter();
      mode = 'card'; cardT = 0; return;
    case 'say':
      showSay(b.who, b.text); return;
    case 'choice':
      showChoice(b); return;
    case 'look':
      showLook(b.hint); return;
    case 'fight':
      startFight(b.foes, b.objective); return;
    case 'targets':
      startTrial(b.count, b.time); return;
    case 'wheel':
      startWheel(b.result); return;
    case 'end':
      showEnd(); return;
    default:
      director.next(); void runBeat();
  }
}

/** Music for a beat: fights get the fight loop (bosses their own), everything else the quiet story loop. */
function moodFor(b: Beat): Mood {
  if (b.t === 'fight') return b.foes.some((f) => f.boss) ? 'boss' : 'fight';
  if (b.t === 'targets') return 'fight';
  if (b.t === 'end') return 'end';
  if (b.t === 'wheel') return sound.music.mood;
  return 'story';
}

function showSay(who: string, text: string): void {
  stageStandIn(who);
  const thought = who === 'Jin' && text.startsWith('(');
  const at = thought ? undefined : markSpeaker(who);
  placeUI(VR.panelDistance, at);
  panel.mesh.visible = true;
  panel.ctx.font = panelFont(thought);
  const lines = wrap(panel.ctx, text, PANEL_W - 80);
  typing = { who, text, lines, total: text.length, shown: 0, drawn: -1, start: clockT, done: false, thought };
  drawPanel(who, lines, 0, false, thought);
  if (who === 'SYSTEM') sound.ding();
  sound.voices.say(who, text);
  mode = 'say';
}

let choiceBeat: Extract<Beat, { t: 'choice' }> | null = null;
let endButtons: { label: string; act: () => void }[] | null = null;
function showButtons(labels: string[]): void {
  buttons.forEach((b, i) => { b.mesh.visible = i < labels.length; if (i < labels.length) drawButton(i, labels[i], false); });
}
function showChoice(b: Extract<Beat, { t: 'choice' }>, note?: string): void {
  choiceBeat = b; endButtons = null;
  const at = b.who ? markSpeaker(b.who) : undefined;
  placeUI(VR.panelDistance, at, -VR.choiceRaise);
  panel.mesh.visible = true;
  const text = note ? `${b.prompt}   ${note}` : b.prompt;
  panel.ctx.font = panelFont(false);
  drawPanel(b.who ?? '', wrap(panel.ctx, text, PANEL_W - 80), text.length, false);
  showButtons(b.options.map((o) => o.label));
  mode = 'choice';
}

function lookFooter(): string {
  const here = set?.notes.length ?? 0;
  const seen = set?.notes.filter((n) => found.has(n.title)).length ?? 0;
  return `details here: ${seen} / ${here}`;
}
function showLook(text: string): void {
  choiceBeat = null;
  placeUI(VR.panelDistance, undefined, VR.panelDrop + 0.1);
  panel.mesh.visible = true;
  panel.ctx.font = panelFont(true);
  drawPanel('', wrap(panel.ctx, text, PANEL_W - 80), text.length, false, true, lookFooter());
  endButtons = [{ label: 'Continue', act: () => { director.next(); void runBeat(); } }];
  showButtons(['Continue']);
  buttons[0].mesh.position.y = -0.4;
  mode = 'look';
}
function refreshLook(): void {
  const b = director.beat;
  if (mode !== 'look' || b?.t !== 'look') return;
  panel.ctx.font = panelFont(true);
  drawPanel('', wrap(panel.ctx, b.hint, PANEL_W - 80), b.hint.length, false, true, lookFooter());
}

function showEnd(): void {
  clearFight();
  sound.voices.stop();
  sound.music.setMood('end');
  hidePanels();
  placeUI(VR.panelDistance, undefined, -VR.choiceRaise);
  panel.mesh.visible = true;
  const text = 'THE END of Book One. Officially, Jin Rowe is still F-rank. Thank you for walking it slowly.';
  panel.ctx.font = panelFont(false);
  const got = [...found].filter((t) => ALL_NOTES.has(t)).length;
  drawPanel('', wrap(panel.ctx, text, PANEL_W - 80), text.length, false, false, `story details found: ${got} / ${ALL_NOTES.size}`);
  endButtons = [
    { label: 'Walk it again from the Prologue', act: () => begin(0) },
    { label: 'Play the full action game', act: () => { void renderer.xr.getSession()?.end(); location.href = '../'; } },
  ];
  choiceBeat = null;
  showButtons(endButtons.map((e) => e.label));
  writeSave({ chapter: 0, max: CHAPTERS.length - 1 });
  mode = 'ended';
}

// ---------------------------------------------------------------- chapter cards and the wheel
let cardT = 0;
let wheelSpin: { t: number; dur: number; to: number; lastTick: number } | null = null;
function startWheel(result: string): void {
  placeUI(2.4, undefined, 0);
  drawWheel();
  wheel.mesh.rotation.z = 0;
  wheel.mesh.visible = true; wheelPointer.visible = true;
  const idx = Math.max(0, WHEEL_NAMES.indexOf(result));
  // Segment idx sits idx/n clockwise from the top; turning the plane by that brings it under the pointer.
  wheelSpin = { t: 0, dur: VR.wheelSpin, to: Math.PI * 2 * VR.wheelTurns + (idx / WHEEL_NAMES.length) * Math.PI * 2, lastTick: 0 };
  mode = 'wheel';
}

// ---------------------------------------------------------------- fights
interface FoeView { foe: Foe; g: THREE.Group; bar?: THREE.Group; dying: number; phase: number; top: number }
/** Body height at scale 1, for boss bars. */
const FOE_TOP: Record<string, number> = { general: 1.0, queen: 1.3, goblinCommander: 1.4, guardian: 1.9 };
let enc: Encounter | null = null;
const views = new Map<number, FoeView>();
let trial: { count: number; time: number; left: number } | null = null;
let fightEnding = false;
let lastShot = -1;

function encounterTuning(extra: Partial<typeof VR> | typeof VR.trialSpawn = {}) {
  return { ...VR, spawnArc: set?.arc ?? VR.spawnArc, ...extra };
}

/** Foe kinds that were already standing there as a talking stand-in: they appear full size. */
let staged = new Set<string>();
function startFight(foes: Extract<Beat, { t: 'fight' }>['foes'], text: string): void {
  clearFight();
  staged = new Set([...standIns.keys()].map((w) => FOE_SPEAKERS[w]));
  clearStandIns();
  enc = new Encounter(foes, VR_FOES, encounterTuning());
  fightEnding = false;
  objectiveLabel = '';
  drawObjective(text);
  placeObjective();
  objective.mesh.visible = true;
  mode = 'fight';
}

function startTrial(count: number, time: number): void {
  clearFight();
  enc = new Encounter([{ kind: 'target', count }], VR_FOES, encounterTuning(VR.trialSpawn));
  trial = { count, time, left: time };
  fightEnding = false;
  objectiveLabel = '';
  placeObjective();
  objective.mesh.visible = true;
  mode = 'targets';
}

function placeObjective(): void {
  const st = set?.stations[stationIndex] ?? rig.position;
  objective.mesh.position.set(st.x, 2.7, st.z - 5);
  objective.mesh.rotation.set(0, 0, 0);
}

function clearFight(): void {
  for (const v of views.values()) removeView(v);
  views.clear();
  enc = null; trial = null;
  objective.mesh.visible = false;
  for (const h of hands) h.firing = false;
  screenFiring = false;
}

function removeView(v: FoeView): void {
  scene.remove(v.g); disposeTree(v.g);
  if (v.bar) { scene.remove(v.bar); v.bar.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }
}

const barBg = new THREE.MeshBasicMaterial({ color: 0x220808, depthTest: false, fog: false });
const barFill = new THREE.MeshBasicMaterial({ color: 0xe04030, depthTest: false, fog: false });
function hpBar(): THREE.Group {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.1), barBg);
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.07), barFill);
  fill.position.z = 0.001; bg.renderOrder = 11; fill.renderOrder = 12;
  g.add(bg, fill);
  return g;
}

function addFoeView(f: Foe): void {
  const g = foeMesh(f.kind, f.scale);
  if (f.vital) g.add(vitalSticker(f.kind));
  g.position.set(f.x, 0, f.z);
  g.userData.foeId = f.id;
  if (!staged.has(f.kind)) g.scale.multiplyScalar(0.01);
  g.lookAt(rig.position.x, 0, rig.position.z);
  scene.add(g);
  const v: FoeView = { foe: f, g, dying: 0, phase: Math.random() * 6, top: FOE_TOP[f.kind] ?? 2.0 };
  if (f.boss) { v.bar = hpBar(); scene.add(v.bar); }
  views.set(f.id, v);
}

function finishFight(): void {
  if (fightEnding) return;
  fightEnding = true;
  const token = beatToken;
  inputLock = clockT + VR.fightOutro + VR.afterFightLock;
  for (const h of hands) h.firing = false;
  screenFiring = false;
  void (async () => {
    await wait(VR.fightOutro);
    if (token !== beatToken) return;
    clearFight();
    director.next();
    void runBeat();
  })();
}

function updateFight(dt: number): void {
  if (!enc || !set || fightEnding) return;
  camera.getWorldPosition(_head);
  const t = enc.update(dt, _head.x, _head.z, 0, -1);
  for (const f of t.spawned) addFoeView(f);
  if (t.struck.length) { edgeFlash(0xc01010, VR.hitFlash); sound.struck(); pulseAll(1, 120); }
  for (const f of t.vanished) { const v = views.get(f.id); if (v) v.dying = 0.001; }
  if (trial) {
    trial.left -= dt;
    let hits = 0; for (const f of enc.foes) if (!f.alive) hits++;
    drawObjective(`TRIAL ONE   targets ${hits} / ${trial.count}   time ${Math.max(0, Math.ceil(trial.left))}s`);
    if (trial.left <= 0 && !enc.done) {
      fightEnding = true;
      mode = 'busy';
      const token = beatToken;
      void (async () => {
        await wait(1);
        if (token !== beatToken) return;
        clearFight();
        director.fail();
        void runBeat();
      })();
      return;
    }
  }
  if (enc.done) finishFight();
}

function updateFoeViews(dt: number): void {
  camera.getWorldPosition(_head);
  for (const v of views.values()) {
    const { foe, g } = v;
    if (v.dying > 0) {
      v.dying += dt;
      g.scale.multiplyScalar(Math.max(0, 1 - dt * 2.5));
      g.position.y -= dt * 0.6;
      g.rotation.z += dt * 2;
      if (v.bar) v.bar.visible = false;
      if (v.dying > 0.7) { removeView(v); views.delete(foe.id); }
      continue;
    }
    const want = foe.scale;
    if (g.scale.x < want) g.scale.setScalar(Math.min(want, g.scale.x + dt * want * 1.5));
    v.phase += dt * (foe.speed * 6 + 1);
    const prevX = g.position.x; const prevZ = g.position.z;
    g.position.x += (foe.x - g.position.x) * Math.min(1, dt * 8);
    g.position.z += (foe.z - g.position.z) * Math.min(1, dt * 8);
    const moved = Math.hypot(g.position.x - prevX, g.position.z - prevZ) > 0.0005;
    g.position.y = foe.kind === 'target' ? 0.2 + Math.sin(v.phase) * 0.15 : moved ? Math.abs(Math.sin(v.phase)) * 0.06 * foe.scale : 0;
    g.lookAt(_head.x, g.position.y, _head.z);
    if (foe.vital) {
      const vital = g.getObjectByName('vital');
      if (vital) vital.scale.setScalar(1 + Math.max(0, Math.sin(v.phase * 1.5)) * 0.5);
    }
    if (v.bar) {
      v.bar.position.set(g.position.x, v.top * foe.scale + 0.4, g.position.z);
      v.bar.lookAt(_head);
      const fill = v.bar.children[1];
      fill.scale.x = Math.max(0.001, foe.hp / foe.maxHp);
      fill.position.x = -0.68 * (1 - fill.scale.x);
    }
  }
}

// ---------------------------------------------------------------- shooting
const tracerMat = new THREE.LineBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.9, fog: false });
const tracers = Array.from({ length: 6 }, () => {
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), tracerMat);
  line.visible = false; line.frustumCulled = false; scene.add(line);
  return { line, life: 0 };
});
let tracerNext = 0;
const boomGeo = new THREE.SphereGeometry(1, 16, 12);
const booms: { m: THREE.Mesh; life: number }[] = [];
const shootTargets: THREE.Object3D[] = [];

function shoot(ray: THREE.Ray, from: Hand | null): void {
  if (clockT - lastShot < VR.fireCooldown || fightEnding) return;
  lastShot = clockT;
  sound.shot();
  pulse(from, 0.5, 30);
  const gun = from ? from.gun : screenGun;
  const muzzlePos = gun.getObjectByName('muzzle')!.getWorldPosition(_v);
  gun.rotation.x = 0.25;
  const fl = gun.getObjectByName('flash') as THREE.Mesh;
  (fl.material as THREE.MeshBasicMaterial).opacity = 1; fl.rotation.z = Math.random() * 3;

  raycaster.set(ray.origin, ray.direction);
  raycaster.far = 80;
  shootTargets.length = 0;
  for (const v of views.values()) if (v.dying === 0) shootTargets.push(v.g);
  if (set) for (const b of set.barrels) shootTargets.push(b);
  const hit = raycaster.intersectObjects(shootTargets, true)[0];
  const tr = tracers[tracerNext++ % tracers.length];
  const pos = tr.line.geometry.attributes.position as THREE.BufferAttribute;
  pos.setXYZ(0, muzzlePos.x, muzzlePos.y, muzzlePos.z);
  if (hit) pos.setXYZ(1, hit.point.x, hit.point.y, hit.point.z);
  else pos.setXYZ(1, ray.origin.x + ray.direction.x * 40, ray.origin.y + ray.direction.y * 40, ray.origin.z + ray.direction.z * 40);
  pos.needsUpdate = true; tr.line.visible = true; tr.life = 0.09;
  if (!hit || !enc) return;
  let o: THREE.Object3D | null = hit.object;
  let vital = false;
  while (o && o.userData.foeId === undefined && o.name !== 'barrel') { if (o.name === 'vital') vital = true; o = o.parent; }
  if (!o) return;
  if (o.name === 'barrel') { explode(o); return; }
  const id = o.userData.foeId as number;
  const killed = enc.hit(id, VR.shotDamage, vital);
  if (killed) { sound.kill(); pulse(from, 0.8, 60); const v = views.get(id); if (v) v.dying = 0.001; } else sound.hit();
}

function explode(barrel: THREE.Object3D): void {
  if (!set || !enc) return;
  set.barrels.splice(set.barrels.indexOf(barrel), 1);
  sound.boom();
  pulseAll(1, 200);
  edgeFlash(0xff8020, 0.15);
  const p = barrel.position;
  const boom = new THREE.Mesh(boomGeo, new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.9, fog: false }));
  boom.position.set(p.x, 0.8, p.z); scene.add(boom);
  booms.push({ m: boom, life: 0.6 });
  barrel.visible = false;
  for (const f of enc.blast(p.x, p.z, VR.barrelRadius, VR.barrelDamage)) { const v = views.get(f.id); if (v) v.dying = 0.001; }
}

// ---------------------------------------------------------------- notes: picked by a small cone, not by the mesh
const NOTE_COS = Math.cos(THREE.MathUtils.degToRad(VR.noteCone));
function noteNear(ray: THREE.Ray): Note | undefined {
  if (!set) return undefined;
  let best: Note | undefined; let bestDot = NOTE_COS;
  for (const n of set.notes) {
    if (!n.obj.visible) continue;
    (n.obj.getObjectByName('noteGlow') ?? n.obj).getWorldPosition(_v).sub(ray.origin);
    if (_v.length() > 30) continue;
    const d = _v.normalize().dot(ray.direction);
    if (d > bestDot) { bestDot = d; best = n; }
  }
  return best;
}

// ---------------------------------------------------------------- select (trigger, click, tap, space)
/** Pointing input (trigger, click, tap). `button` = a plain "continue" press (Space, A/X) that never opens notes. */
function select(ray: THREE.Ray, from: Hand | null, button = false): void {
  if (mode === 'fight' || mode === 'targets') { shoot(ray, from); return; }
  if (clockT < inputLock) return;
  if (button) { if (mode === 'say') advanceSay(); else if (mode === 'card' && cardT > 1.5) endCard(); return; }
  raycaster.set(ray.origin, ray.direction); raycaster.far = 60;
  const btnHit = raycaster.intersectObjects(buttons.filter((b) => b.mesh.visible).map((b) => b.mesh), false)[0];
  if ((mode === 'choice' || mode === 'ended' || mode === 'look') && btnHit) { pressButton(btnHit.object.userData.button as number); return; }
  if (mode === 'say' || mode === 'choice' || mode === 'look' || mode === 'ended') {
    const onPanel = panel.mesh.visible && raycaster.intersectObject(panel.mesh, false).length > 0;
    const n = onPanel ? undefined : noteNear(ray);
    if (n) { showTip(n); return; }
  }
  if (mode === 'say') advanceSay();
  else if (mode === 'card' && cardT > 1.5) endCard();
}

function pressButton(i: number): void {
  if (!buttons[i]?.mesh.visible) return;
  sound.page();
  if ((mode === 'ended' || mode === 'look') && endButtons) { endButtons[i]?.act(); return; }
  if (!choiceBeat) return;
  const r = director.choose(i);
  if (r.retry) { showChoice(choiceBeat, r.retry); return; }
  choiceBeat = null;
  void runBeat();
}

function advanceSay(): void {
  if (!typing.done) { typing.shown = typing.total; return; }
  if (clockT - typing.start < VR.minRead) return;
  sound.page();
  director.next();
  void runBeat();
}

function endCard(): void {
  if (mode !== 'card') return;
  card.mesh.visible = false;
  director.next();
  void runBeat();
}

let tipLife = 0;
let tipNote: Note | null = null;
function showTip(n: Note): void {
  drawTip(n);
  tipNote = n;
  if (!found.has(n.title)) { found.add(n.title); writeSave({ found: [...found] }); refreshLook(); }
  const p = (n.obj.getObjectByName('noteGlow') ?? n.obj).getWorldPosition(new THREE.Vector3());
  camera.getWorldPosition(_head);
  const toNote = p.clone().sub(_head); const d = toNote.length(); toNote.normalize();
  tip.mesh.position.copy(_head).addScaledVector(toNote, THREE.MathUtils.clamp(d - 0.4, 1.2, 1.8));
  tip.mesh.position.y = THREE.MathUtils.clamp(p.y + 0.35, _head.y - 0.5, _head.y + 0.3);
  tip.mesh.lookAt(_head);
  const lp = tipLine.geometry.attributes.position as THREE.BufferAttribute;
  lp.setXYZ(0, tip.mesh.position.x, tip.mesh.position.y - 0.36, tip.mesh.position.z); lp.setXYZ(1, p.x, p.y, p.z); lp.needsUpdate = true;
  tip.mesh.visible = true; tipLine.visible = d > 2; tipLife = VR.tipLife;
  sound.page();
}
function hideTip(): void { tip.mesh.visible = false; tipLine.visible = false; tipLife = 0; tipNote = null; }

// ---------------------------------------------------------------- screen controls: drag to look, click/tap to act
let drag: { x: number; y: number; moved: number; t: number; id: number } | null = null;
const pointerNdc = new THREE.Vector2(0, 0);
let yaw = 0; let pitch = 0;
let screenFiring = false;
const held = new Set<string>();
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (drag) return; // a second finger
  drag = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now(), id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
  pointerNdc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  // Mouse: hold to fire. Touch keeps tap-to-shoot so a drag can still look around.
  if ((mode === 'fight' || mode === 'targets') && e.pointerType === 'mouse') { screenFiring = true; select(rayFromScreen(pointerNdc.x, pointerNdc.y), null); }
});
canvas.addEventListener('pointermove', (e) => {
  pointerNdc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  if (!drag || drag.id !== e.pointerId || renderer.xr.isPresenting) return;
  const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  drag.x = e.clientX; drag.y = e.clientY;
  const k = e.pointerType === 'touch' ? 0.006 : 0.004;
  yaw -= dx * k; pitch = Math.max(-1.3, Math.min(1.3, pitch - dy * k));
});
canvas.addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const tap = drag.moved < 10 && performance.now() - drag.t < 500;
  const wasFiring = screenFiring;
  drag = null; screenFiring = false;
  if (tap && mode !== 'title' && !wasFiring) {
    pointerNdc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    select(rayFromScreen(pointerNdc.x, pointerNdc.y), null);
  }
});
canvas.addEventListener('pointercancel', () => { drag = null; screenFiring = false; });
window.addEventListener('keydown', (e) => {
  if (mode === 'title') return;
  held.add(e.code);
  if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); select(rayFromScreen(0, 0), null, true); }
  if (/^Digit[1-4]$/.test(e.code) && (mode === 'choice' || mode === 'ended' || mode === 'look')) pressButton(Number(e.code.slice(5)) - 1);
});
window.addEventListener('keyup', (e) => { held.delete(e.code); });
window.addEventListener('blur', () => { held.clear(); screenFiring = false; });
const reticle = document.getElementById('reticle')!;

// ---------------------------------------------------------------- hover feedback, rays, snap turn
let hoveredNote: Note | null = null;
const visButtons: THREE.Object3D[] = [];
function updatePointers(): void {
  visButtons.length = 0;
  for (const b of buttons) if (b.mesh.visible) visButtons.push(b.mesh);
  const browsing = mode === 'say' || mode === 'choice' || mode === 'look' || mode === 'ended';
  let over = -1;
  let note: Note | null = null;
  const check = (r: THREE.Ray) => {
    raycaster.set(r.origin, r.direction); raycaster.far = 40;
    if (visButtons.length) { const h = raycaster.intersectObjects(visButtons, false)[0]; if (h) over = h.object.userData.button as number; }
    if (browsing && over < 0 && !note) note = noteNear(r) ?? null;
  };
  if (renderer.xr.isPresenting) { for (const h of hands) if (h.source) check(rayFrom(h.ctl, h.r)); } else check(rayFromScreen(pointerNdc.x, pointerNdc.y));
  for (const b of buttons) {
    if (!b.mesh.visible) continue;
    const i = b.mesh.userData.button as number; const hv = i === over;
    if (b.mesh.userData.hover !== hv) drawButton(i, b.mesh.userData.label as string, hv);
  }
  if (note !== hoveredNote) { if (note) pulseAll(0.3, 20); hoveredNote = note; }
  canvas.style.cursor = over >= 0 ? 'pointer' : note ? 'help' : mode === 'fight' || mode === 'targets' ? 'crosshair' : 'grab';
}

function updateHands(): void {
  for (const h of hands) {
    if (!h.source) { h.dot.visible = false; continue; }
    // Ray length and a cursor dot on whatever UI it points at.
    raycaster.set(h.r.origin, h.r.direction); raycaster.far = 40;
    if (panel.mesh.visible) visButtons.push(panel.mesh);
    const hit = visButtons.length ? raycaster.intersectObjects(visButtons, false)[0] : undefined;
    if (panel.mesh.visible) visButtons.pop();
    h.ray.scale.z = hit ? hit.distance : 6;
    h.dot.visible = !!hit;
    if (hit) h.dot.position.copy(hit.point);
    const pad = h.source.gamepad;
    // Snap turn on the thumbstick, around the head.
    const ax = pad?.axes;
    const x = ax ? (ax.length >= 4 ? ax[2] : ax[0] ?? 0) : 0;
    if (Math.abs(x) > 0.7 && !h.turnLatch) {
      h.turnLatch = true;
      camera.getWorldPosition(_head);
      const a = -Math.sign(x) * VR.snapTurn;
      rig.position.sub(_head).applyAxisAngle(_UP, a).add(_head);
      rig.rotation.y += a;
    }
    if (Math.abs(x) < 0.3) h.turnLatch = false;
    // A / X also continues the story.
    const btn = pad?.buttons?.[4]?.pressed ?? false;
    if (btn && !h.buttonLatch && mode === 'say') select(h.r, h, true);
    h.buttonLatch = btn;
    if (h.firing) shoot(h.r, h);
    h.gun.rotation.x *= 0.8;
  }
}

// ---------------------------------------------------------------- actors: speakers gesture, others breathe and turn to them
function updateActors(t: number, dt: number): void {
  if (!set) return;
  let i = 0;
  for (const fig of Object.values(set.actors)) {
    i++;
    const parts = fig.userData.parts as { head: THREE.Object3D; armL: THREE.Object3D; armR: THREE.Object3D } | undefined;
    if (!parts) continue;
    const base = (fig.userData.baseScale as number | undefined) ?? (fig.userData.baseScale = fig.scale.y);
    fig.scale.y = base * (1 + Math.sin(t * 1.2 + i) * 0.008);
    const talking = fig === speaking && mode === 'say' && !typing.done;
    parts.head.rotation.x = talking ? Math.sin(t * 9) * 0.05 : parts.head.rotation.x * 0.9;
    parts.armR.rotation.x = talking ? -0.5 + Math.sin(t * 3) * 0.25 : parts.armR.rotation.x * 0.92;
    if (speaking && fig !== speaking && speaking.parent) {
      speaking.getWorldPosition(_v);
      const want = Math.atan2(_v.x - fig.position.x, _v.z - fig.position.z);
      let d = want - fig.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      fig.rotation.y += d * Math.min(1, dt * 3);
    }
  }
}

// ---------------------------------------------------------------- the loop
const clock = new THREE.Clock();
let paused = false;
let timeScale = 1; // play-test hook only
renderer.setAnimationLoop(() => {
  sound.music.tick();
  const dt = Math.min(clock.getDelta(), 0.05) * timeScale;
  if (paused) { renderer.render(scene, camera); return; }
  clockT += dt;
  if (!renderer.xr.isPresenting) {
    if (held.has('ArrowLeft') || held.has('KeyA')) yaw += dt * 1.5;
    if (held.has('ArrowRight') || held.has('KeyD')) yaw -= dt * 1.5;
    if (held.has('ArrowUp') || held.has('KeyW')) pitch = Math.min(1.3, pitch + dt * 1.2);
    if (held.has('ArrowDown') || held.has('KeyS')) pitch = Math.max(-1.3, pitch - dt * 1.2);
    camera.rotation.set(pitch, yaw, 0);
  }
  set?.tick(clockT, dt);
  updateActors(clockT, dt);

  veilMat.opacity += (veilTarget - veilMat.opacity) * Math.min(1, dt / (VR.fade * 0.35));
  veil.visible = veilMat.opacity > 0.01;
  if (flash > 0) flash -= dt;
  edgeMat.opacity = Math.min(0.2, Math.max(0, flash) * 0.8);
  edge.visible = edgeMat.opacity > 0.005;

  if (mode === 'say' && !typing.done) {
    typing.shown = Math.min(typing.total, typing.shown + dt * VR.charsPerSec);
    const now = Math.floor(typing.shown);
    // Redraw at word boundaries only: whole words appear, no mid-line jumps, fewer texture uploads.
    if (now >= typing.total) { typing.done = true; drawPanel(typing.who, typing.lines, typing.total, true, typing.thought); }
    else if (now !== typing.drawn && typing.text[now] === ' ') {
      typing.drawn = now;
      drawPanel(typing.who, typing.lines, now, false, typing.thought);
    }
  }
  if (mode === 'card') {
    cardT += dt;
    card.material.opacity = Math.max(0, Math.min(1, cardT / VR.cardFadeIn, (VR.chapterHold - cardT) / VR.cardFadeOut));
    if (cardT >= VR.chapterHold) endCard();
  }
  if (mode === 'wheel' && wheelSpin) {
    wheelSpin.t += dt;
    const k = Math.min(1, wheelSpin.t / wheelSpin.dur);
    const ang = wheelSpin.to * (1 - Math.pow(1 - k, 3));
    wheel.mesh.rotation.z = ang;
    const seg = Math.floor(ang / ((Math.PI * 2) / WHEEL_NAMES.length));
    if (seg !== wheelSpin.lastTick) { wheelSpin.lastTick = seg; sound.spin(); }
    if (wheelSpin.t > wheelSpin.dur + VR.wheelSettle) { wheelSpin = null; sound.ding(); director.next(); void runBeat(); }
  }
  updatePointers();
  updateHands();
  const fighting = mode === 'fight' || mode === 'targets';
  if (screenFiring && fighting) select(rayFromScreen(pointerNdc.x, pointerNdc.y), null);
  if (held.has('Space') && fighting) select(rayFromScreen(0, 0), null);
  if (fighting) updateFight(dt);
  updateFoeViews(dt);
  if (tipLife > 0) { tipLife -= dt; if (tipLife <= 0) hideTip(); }
  if (set) for (const n of set.notes) {
    const g = n.obj.getObjectByName('noteGlow');
    if (g) g.scale.setScalar(((g.userData.base as number) ?? 1) * (n === hoveredNote || n === tipNote ? 1.8 : 1 + Math.sin(clockT * 2.4) * 0.15) * (found.has(n.title) ? 0.7 : 1));
  }
  for (const tr of tracers) if (tr.life > 0) { tr.life -= dt; if (tr.life <= 0) tr.line.visible = false; }
  for (let i = booms.length - 1; i >= 0; i--) {
    const b = booms[i]; b.life -= dt; b.m.scale.setScalar(1 + (0.6 - b.life) * 6); (b.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, b.life * 1.5);
    if (b.life <= 0) { scene.remove(b.m); (b.m.material as THREE.Material).dispose(); booms.splice(i, 1); }
  }
  for (const g of gunsForFlash) { const m = (g.getObjectByName('flash') as THREE.Mesh).material as THREE.MeshBasicMaterial; m.opacity *= 0.6; }
  screenGun.rotation.x *= 0.8;
  screenGun.visible = !renderer.xr.isPresenting && fighting;
  reticle.style.display = !renderer.xr.isPresenting && fighting ? 'block' : 'none';
  if (ring.visible) ring.rotation.z += dt * 0.6;
  renderer.render(scene, camera);
});
const gunsForFlash = [screenGun, ...hands.map((h) => h.gun)];

/** Re-place the open panel (after entering or leaving VR). */
function replaceUI(): void {
  if (panel.mesh.visible || wheel.mesh.visible) placeUI(...lastPlace);
  if (objective.mesh.visible) placeObjective();
}

// ---------------------------------------------------------------- title, VR entry, leaving VR
const title = document.getElementById('title')!;
const chapterList = document.getElementById('chapters')!;
const vrBtn = document.getElementById('enter-vr') as HTMLButtonElement;
const screenBtn = document.getElementById('play-screen') as HTMLButtonElement;
const vrNote = document.getElementById('vr-note')!;
const seatedBox = document.getElementById('seated') as HTMLInputElement;
const reenter = document.getElementById('reenter-vr') as HTMLButtonElement;
let chosenChapter = 0;
let xrOk = false;

function renderChapterList(): void {
  const save = readSave();
  for (const f of save?.found ?? []) found.add(f);
  const max = save?.max ?? 0;
  chosenChapter = Math.min(save?.chapter ?? 0, CHAPTERS.length - 1);
  chapterList.innerHTML = '';
  CHAPTERS.forEach((c, i) => {
    const b = document.createElement('button');
    b.textContent = c.title;
    b.className = 'chapter' + (i === chosenChapter ? ' on' : '');
    b.disabled = i > max;
    b.onclick = () => { chosenChapter = i; [...chapterList.children].forEach((x, j) => x.classList.toggle('on', j === i)); };
    chapterList.appendChild(b);
  });
}

function begin(chapter: number): void {
  title.style.display = 'none';
  lastSavedChapter = -1;
  beatToken++;
  clearFight();
  clearStandIns();
  hidePanels();
  hideTip();
  inputLock = 0;
  director.start(chapter);
  yaw = 0; pitch = 0;
  veilTarget = 1;
  void runBeat();
}

screenBtn.onclick = () => {
  sound.unlock(); sound.voices.prime();
  if (mode !== 'title') { title.style.display = 'none'; return; }
  begin(chosenChapter);
};
seatedBox.onchange = () => { seated = seatedBox.checked; };
// Music / Sound / Voices switches (shared with the action game through the same browser storage).
for (const c of ['music', 'sfx', 'voice'] as AudioChannel[]) {
  const box = document.getElementById(`audio-${c}`) as HTMLInputElement | null;
  if (!box) continue;
  box.checked = vrPrefs.get(c);
  box.onchange = () => vrPrefs.set(c, box.checked);
  vrPrefs.onChange((s) => { box.checked = s[c]; });
}
window.addEventListener('keydown', (e) => { if ((e.key === 'm' || e.key === 'M') && !e.repeat) vrPrefs.toggle('music'); });
window.addEventListener('pagehide', () => sound.voices.stop()); // Chrome keeps speaking across navigation
document.addEventListener('visibilitychange', () => {
  if (renderer.xr.isPresenting) return; // the XR session's own visibility event handles headsets
  if (document.hidden) { sound.voices.stop(); void sound.ctx?.suspend().catch(() => {}); } else if (sound.ctx) sound.unlock();
});

async function enterVR(): Promise<void> {
  const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
  if (!xr) return;
  sound.unlock(); sound.voices.prime();
  let session: XRSession | null = null;
  try {
    session = await xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    // No floor tracking: use an eye-level space and lift the world by eye height.
    let space: XRReferenceSpaceType = 'local-floor';
    try { await session.requestReferenceSpace('local-floor'); } catch { space = 'local'; }
    renderer.xr.setReferenceSpaceType(space);
    floorLift = space === 'local' ? VR.eyeHeight : 0;
    await renderer.xr.setSession(session);
    title.style.display = 'none';
    reenter.style.display = 'none';
    if (mode === 'title') begin(chosenChapter);
    else {
      // Wait for the first head pose, then stand on the station and bring the panel back in view.
      await wait(0.15);
      moveTo(stationIndex);
      replaceUI();
    }
  } catch (err) {
    void session?.end().catch(() => {});
    vrNote.textContent = `Could not start VR: ${(err as Error).message}`;
  }
}

async function setupVR(): Promise<void> {
  const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
  xrOk = xr ? await xr.isSessionSupported('immersive-vr').catch(() => false) : false;
  if (!xrOk) {
    vrBtn.disabled = true;
    vrBtn.textContent = 'VR not available here';
    vrNote.textContent = window.isSecureContext
      ? 'Open this page in your headset\'s browser (Quest Browser, Pico, Vision Pro Safari) to play in VR. It also plays right here: drag to look, click or tap to act.'
      : 'VR needs a secure (https) page.';
    return;
  }
  vrBtn.onclick = () => void enterVR();
  reenter.onclick = () => void enterVR();
}
renderer.xr.addEventListener('sessionstart', () => {
  const s = renderer.xr.getSession();
  s?.addEventListener('visibilitychange', () => {
    paused = s.visibilityState !== 'visible';
    if (paused) { sound.voices.stop(); sound.suspend(); } else sound.unlock();
  });
});
renderer.xr.addEventListener('sessionend', () => {
  paused = false;
  if (!document.hidden) sound.unlock(); // the session may have ended while blurred, with sound suspended
  camera.position.set(0, VR.eyeHeight, 0);
  camera.fov = 70; camera.zoom = 1;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  hands.forEach((h) => { h.ctl.visible = false; h.source = null; h.firing = false; h.dot.visible = false; });
  moveTo(stationIndex);
  replaceUI();
  if (mode !== 'title' && xrOk) reenter.style.display = 'block';
});

// Offline play once visited (the worker lives at the site root, next to the action game's).
if ('serviceWorker' in navigator && location.protocol === 'https:') void navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});

// Start: the mansion behind the title, right away (no waiting on fonts or XR checks).
renderChapterList();
loadSet('mansion');
veilTarget = 0.35;
void (async () => {
  try { await Promise.race([document.fonts.load(`40px ${FONT}`), new Promise((r) => setTimeout(r, 2500))]); } catch { /* fallback font */ }
  await setupVR();
})();

// Play-test hooks.
(window as unknown as Record<string, unknown>).vr = {
  director,
  state: () => ({
    mode, chapter: director.chapterIndex, beat: director.beat, station: stationIndex, found: found.size, totalNotes: ALL_NOTES.size,
    foes: [...views.values()].filter((v) => v.dying === 0).map((v) => {
      const vit = v.g.getObjectByName('vital');
      const vp = vit ? vit.getWorldPosition(new THREE.Vector3()) : null;
      return { id: v.foe.id, kind: v.foe.kind, x: v.g.position.x, z: v.g.position.z, y: v.g.position.y, scale: v.foe.scale, hp: v.foe.hp, vital: vp && { x: vp.x, y: vp.y, z: vp.z } };
    }),
    barrels: set?.barrels.map((b) => ({ x: b.position.x, z: b.position.z })) ?? [],
    trial: trial ? { left: trial.left } : null,
    tip: tip.mesh.visible ? tipNote?.title ?? null : null,
    speaker: speaking?.name || (speaking ? 'stand-in' : null),
    standIns: [...standIns.keys()],
  }),
  begin,
  sound,
  audio: () => ({ ctx: sound.ctx?.state ?? 'none', mood: sound.music.mood, playing: sound.music.playing, music: { ...sound.music.stats }, voice: { ...sound.voices.stats }, prefs: vrPrefs.all() }),
  speed: (k: number) => { timeScale = k; },
  select: () => select(rayFromScreen(0, 0), null),
  key: () => select(rayFromScreen(0, 0), null, true),
  press: (i: number) => pressButton(i),
  /** Aim the screen camera at a world point. */
  aim: (x: number, y: number, z: number) => {
    camera.getWorldPosition(_head);
    const d = new THREE.Vector3(x, y, z).sub(_head);
    yaw = Math.atan2(-d.x, -d.z); pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    camera.rotation.set(pitch, yaw, 0); camera.updateMatrixWorld(true);
  },
  notes: () => set?.notes.map((n) => { const p = (n.obj.getObjectByName('noteGlow') ?? n.obj).getWorldPosition(new THREE.Vector3()); return { title: n.title, x: p.x, y: p.y, z: p.z }; }) ?? [],
};
