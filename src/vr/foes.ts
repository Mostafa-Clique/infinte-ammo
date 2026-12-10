// Foe meshes for the VR edition. Each has a hit body; vital foes carry a glowing "shoot here" sticker.
import * as THREE from 'three';
import { ball, box, cone, cyl, figure } from './build';

function spider(color: number, eye: number): THREE.Group {
  const g = new THREE.Group();
  const body = ball(0.45, color, 0, 0.55, 0); body.scale.set(1, 0.7, 1.3); g.add(body);
  g.add(ball(0.28, color, 0, 0.6, 0.6));
  for (let i = 0; i < 4; i++) g.add(ball(0.04, eye, -0.1 + (i % 2) * 0.2, 0.7 + Math.floor(i / 2) * 0.08, 0.84, { emissive: eye }));
  for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
    const leg = cyl(0.03, 0.02, 1.1, color, side * 0.6, 0.45, -0.3 + k * 0.25);
    leg.rotation.z = side * 1.0; leg.name = 'leg'; g.add(leg);
  }
  return g;
}

function goblin(scale: number): THREE.Group {
  const g = new THREE.Group();
  g.add(cyl(0.22, 0.28, 0.7, 0x4a7a2a, 0, 0.55, 0), ball(0.24, 0x6aa040, 0, 1.08, 0));
  g.add(cone(0.08, 0.3, 0x6aa040, -0.28, 1.15, 0), cone(0.08, 0.3, 0x6aa040, 0.28, 1.15, 0));
  (g.children[2] as THREE.Mesh).rotation.z = 1.3; (g.children[3] as THREE.Mesh).rotation.z = -1.3;
  g.add(ball(0.04, 0xffe040, -0.08, 1.12, 0.21, { emissive: 0xffc000 }), ball(0.04, 0xffe040, 0.08, 1.12, 0.21, { emissive: 0xffc000 }));
  g.add(cyl(0.12, 0.12, 0.4, 0x3a2a1a, -0.13, 0.2, 0), cyl(0.12, 0.12, 0.4, 0x3a2a1a, 0.13, 0.2, 0));
  const club = cyl(0.04, 0.07, 0.7, 0x5a3a1a, 0.35, 0.7, 0.15); club.rotation.x = 0.6; g.add(club);
  if (scale > 1.2) g.add(cyl(0.2, 0.26, 0.12, 0xc8a020, 0, 1.3, 0, 8, { metal: 0.8 }));
  return g;
}

function bones(big: boolean): THREE.Group {
  const g = new THREE.Group();
  const bone = 0xe8dcc0;
  if (!big) {
    // Bone beast: low, four-legged.
    const b = ball(0.4, bone, 0, 0.6, 0); b.scale.set(0.8, 0.6, 1.4); g.add(b);
    g.add(ball(0.25, bone, 0, 0.75, 0.6), ball(0.05, 0xff3010, -0.09, 0.8, 0.82, { emissive: 0xff2000 }), ball(0.05, 0xff3010, 0.09, 0.8, 0.82, { emissive: 0xff2000 }));
    for (const [x, z] of [[-0.25, 0.35], [0.25, 0.35], [-0.25, -0.35], [0.25, -0.35]]) g.add(cyl(0.05, 0.04, 0.5, bone, x, 0.25, z));
    return g;
  }
  g.add(figure(0xe8dcc0, bone, { cloak: false }));
  g.add(box(0.7, 0.08, 0.08, bone, 0, 1.0, 0.15), box(0.6, 0.08, 0.08, bone, 0, 0.9, 0.15));
  g.add(ball(0.03, 0x60c0ff, -0.055, 1.62, 0.15, { emissive: 0x40a0ff }), ball(0.03, 0x60c0ff, 0.055, 1.62, 0.15, { emissive: 0x40a0ff }));
  const sword = box(0.08, 1.4, 0.02, 0xa0a8b0, 0.42, 1.0, 0.25, { metal: 0.8, rough: 0.3 }); g.add(sword);
  return g;
}

function targetDisc(): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const d = cyl(0.5 - i * 0.15, 0.5 - i * 0.15, 0.04 + i * 0.01, i % 2 ? 0xf0f0f0 : 0xc02020, 0, 1.6, 0, 20, { emissive: i % 2 ? 0x202020 : 0x300000 });
    d.rotation.x = Math.PI / 2; g.add(d);
  }
  g.add(cyl(0.03, 0.03, 1.2, 0x5a4a3a, 0, 0.6, -0.05));
  return g;
}

export function foeMesh(kind: string, scale: number): THREE.Group {
  let g: THREE.Group;
  switch (kind) {
    case 'goblin': case 'goblinCommander': g = goblin(scale); break;
    case 'spider': g = spider(0x6a3a7a, 0xff3060); break;
    case 'general': g = spider(0x8a2a3a, 0xffa020); break;
    case 'queen': g = spider(0x3a1a4a, 0xff40ff); g.add(cone(0.25, 0.4, 0xc8a020, 0, 1.1, 0.6, { metal: 0.8 })); break;
    case 'twin': g = figure(0x18181c, 0x707070, { cloak: true }); break;
    case 'thug': g = figure(0x505058, 0xc09070, { hair: 0x201810 }); break;
    case 'tiger': g = figure(0xb06010, 0xc09070); g.add(box(0.5, 0.05, 0.05, 0x111111, 0, 1.3, 0.22)); break;
    case 'ghostHand': case 'clone': g = figure(0x14141c, 0x8a8a8a, { cloak: true, hat: 0x0a0a0a }); break;
    case 'bloodRaven': g = figure(0x501018, 0x8a7a7a, { cloak: true }); break;
    case 'boneBeast': g = bones(false); break;
    case 'guardian': g = bones(true); break;
    case 'target': g = targetDisc(); break;
    case 'elite': g = figure(0x806020, 0xd0a080, { hair: 0x302010 }); break;
    case 'crow': g = figure(0x0a0a10, 0x707070, { cloak: true }); g.add(cone(0.05, 0.18, 0xc0a040, 0, 1.6, 0.2)); (g.children[g.children.length - 1] as THREE.Mesh).rotation.x = Math.PI / 2; break;
    case 'bodyguard': g = figure(0x101010, 0xc09070, { hair: 0x050505 }); g.add(box(0.32, 0.06, 0.04, 0x000000, 0, 1.63, 0.14)); break;
    case 'warden': g = figure(0x050508, 0x6a6a70, { cloak: true, hat: 0x050505 }); g.add(ball(0.04, 0xff2020, -0.06, 1.62, 0.14, { emissive: 0xff0000 }), ball(0.04, 0xff2020, 0.06, 1.62, 0.14, { emissive: 0xff0000 })); break;
    default: g = figure(0x884444);
  }
  if (kind === 'clone') g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const m = ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).clone();
      m.transparent = true; m.opacity = 0.55; m.userData.own = true; (o as THREE.Mesh).material = m;
    }
  });
  g.scale.setScalar(scale);
  return g;
}

/** The glowing weak spot, placed at chest height of the unscaled body. */
export function vitalSticker(kind: string): THREE.Mesh {
  const heart = kind === 'ghostHand';
  const m = ball(heart ? 0.08 : 0.09, heart ? 0xff2040 : 0x40e0ff, 0, 0, 0, { emissive: heart ? 0xff0020 : 0x20c0ff });
  const spiderish = kind === 'general' || kind === 'queen';
  m.position.set(0, spiderish ? 0.62 : 1.2, spiderish ? 0.9 : 0.3);
  m.name = 'vital';
  return m;
}
