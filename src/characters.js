import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { batchParts, gold, leather, loft, mesh, oval, pores, silk, steel, sweep } from './modeling.js';
import { bindActor } from './rig.js';

// Face meshes and UV islands derived from MakeHuman's CC0 system assets.
const root = '/models/cast/';
const textures = new THREE.TextureLoader();
const portraits = new Map();
const faces = new WeakMap();

function texture(file) {
  const map = textures.load(root + file);
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 4;
  return map;
}

const brows = texture('brows.png');
const eyes = texture('eyes.png');
const source = new GLTFLoader().loadAsync(root + 'portraits.glb');

export const castReady = source.then(({ scene }) => {
  for (const variant of ['guide', 'healer', 'elder']) {
    const portrait = new THREE.Group();
    const hairColor = variant === 'elder' ? 0xe3dacf : 0x392620;
    const materials = {
      Skin: new THREE.MeshStandardMaterial({
        map: texture(variant + '.jpg'), roughness: 0.67, roughnessMap: pores.roughnessMap,
        normalMap: pores.normalMap, normalScale: new THREE.Vector2(0.21, 0.21)
      }),
      Hair: new THREE.MeshStandardMaterial({
        map: texture(variant + 'Hair.png'), color: hairColor, alphaTest: 0.34,
        side: THREE.DoubleSide, roughness: 0.63
      }),
      Brow: new THREE.MeshStandardMaterial({ map: brows, color: hairColor, alphaTest: 0.22, side: THREE.DoubleSide }),
      Eye: new THREE.MeshPhysicalMaterial({ map: eyes, roughness: 0.22, clearcoat: 0.7 })
    };
    for (const [part, material] of Object.entries(materials)) {
      const model = scene.getObjectByName(variant + part);
      model.material = material;
      model.name = part;
      model.castShadow = part !== 'Brow';
      model.receiveShadow = true;
      portrait.add(model);
    }
    portraits.set(variant, portrait);
  }
});

export const guideDef = { name: 'GUIDE', robe: 0x27514f, accent: 0xc98836 };
export const healerDef = { name: 'HEALER', robe: 0xe2dac2, accent: 0x397768 };
export const trainerDef = { name: 'TRAINING MASTER', robe: 0x7a2f2f, accent: 0xd8c27a, prop: 'staff' };
export const chiefDef = { name: 'RYUJIN', robe: 0x8a1f1f, accent: 0xd8b04c, prop: 'staff', scale: 1.25 };

function addPortrait(group, def, child) {
  const elder = ['RYUJIN', 'TRAINING MASTER', 'ELDER'].includes(def.name);
  const feminine = ['HEALER', 'POTTER', 'BAKER', 'SHRINE KEEPER'].includes(def.name) || def.facing < 0;
  const variant = def.portrait ?? (elder ? 'elder' : feminine ? 'healer' : 'guide');
  const head = portraits.get(variant).clone();
  head.position.set(0, 2.524, 0.006);
  head.scale.setScalar(child ? 1.2 : 1.08);
  head.scale.x *= 1 + (def.robe % 9 - 4) * 0.009;
  group.add(head);
  const skin = head.getObjectByName('Skin');
  faces.set(group, { head, skin, phase: def.robe % 37 });
  if (elder) {
    const white = new THREE.MeshStandardMaterial({ color: 0xbcb6a4, roughness: 0.87, ...silk });
    for (const side of [-1, 1]) {
      sweep(head, white, [[0, -0.115, 0.198], [side * 0.05, -0.13, 0.19],
        [side * 0.073, -0.18, 0.174], [side * 0.067, -0.244, 0.18]], [0.009, 0.018, 0.012, 0.001]);
    }
    for (let i = -6; i <= 6; i++) {
      sweep(head, white, [[i * 0.012, -0.161, 0.157 - i * i * 0.001],
        [i * 0.011, -0.214, 0.176 - i * i * 0.001], [i * 0.007, -0.32, 0.202],
        [i * 0.004, -0.41 + Math.abs(i) * 0.013, 0.24]], [0.014, 0.024, 0.014, 0.001], 6, 9);
    }
    batchParts(head);
  }
  if (def.cap) {
    const felt = new THREE.MeshStandardMaterial({ ...silk, color:def.accent, roughness:0.92 });
    mesh(head,loft([[0.078,0.24,0.24],[0.145,0.255,0.26],[0.24,0.23,0.235],
      [0.35,0.19,0.19,0.06],[0.39,0.045,0.046,0.12],[0.4,0,0,0.12]],0.018,56),felt);
    mesh(head,loft([[0.081,0.245,0.25],[0.134,0.258,0.268]],0.004),leather);
  }
  if (def.hat) {
    mesh(head, loft([[0.115, 0.47, 0.47], [0.13, 0.47, 0.47], [0.32, 0.065, 0.065],
      [0.325, 0.001, 0.001]], 0.01, 56), new THREE.MeshStandardMaterial({ color: 0xb38a49, ...silk }));
  }
  return head;
}

export function animateFace(group, time, speaking) {
  const face = faces.get(group);
  if (!face) return;
  const t = time + face.phase;
  const blink = Math.max(0, 1 - Math.abs((t % 3.9) - 0.12) / 0.095);
  const { morphTargetInfluences: weights, morphTargetDictionary: names } = face.skin;
  weights[names.Blink] = blink;
  weights[names.Speak] = speaking ? 0.12 + 0.72 * Math.abs(Math.sin(10 * t) * Math.cos(3.1 * t)) : 0;
  face.head.rotation.x = 0.025 * Math.sin(1.8 * t) + (speaking ? 0.052 * Math.sin(4 * t) : 0);
  face.head.rotation.y = 0.06 * Math.sin(0.78 * t);
}

function hand(parent, skin, side) {
  oval(parent, skin, 0, -0.92, 0.085, 0.058, 0.105, 0.089);
  for (let i = 0; i < 4; i++) {
    const z = 0.023 + i * 0.042;
    sweep(parent, skin, [[0, -0.965, z], [-side * 0.008, -1.039, z],
      [-side * 0.041, -1.1 + Math.abs(i - 2) * 0.015, z + 0.01],
      [-side * 0.055, -1.095 + Math.abs(i - 2) * 0.015, z + 0.014]], [0.023, 0.022, 0.016, 0], 7, 7);
  }
  sweep(parent, skin, [[-side * 0.02, -0.91, 0.118], [-side * 0.07, -0.961, 0.163],
    [-side * 0.083, -1.014, 0.151]], [0.041, 0.027, 0.002]);
}

function equipment(group, def, trim) {
  const grip = new THREE.Group();
  if (def.prop === 'staff' || def.prop === 'spear') {
    const spear = def.prop === 'spear';
    const h = spear ? 3.15 : 2.34;
    mesh(grip, new THREE.CylinderGeometry(0.028, 0.033, h, 16), leather, 0.472, h / 2, 0.15);
    for (const y of [0.06, h - 0.15, h - 0.08, 1.02, 1.3]) {
      mesh(grip, new THREE.CylinderGeometry(0.038, 0.038, 0.039, 16), gold, 0.472, y, 0.15);
    }
    if (spear) {
      mesh(grip, loft([[0, 0.026, 0.022], [0.08, 0.091, 0.035], [0.48, 0, 0]], 0, 4),
        steel, 0.472, h, 0.15);
    } else {
      mesh(grip, new THREE.TorusGeometry(0.096, 0.013, 10, 32), gold, 0.472, h + 0.067, 0.15);
      oval(grip, trim, 0.472, h + 0.067, 0.15, 0.047, 0.07, 0.04);
    }
    batchParts(grip);
  }
  if (def.apron) {
    // A fitted bib, tapered skirt, tool loops and hammered rivets follow the torso rig.
    const hide=def.prop==='hammer'?leather:trim;
    mesh(group,loft([[0.93,0.349,0.098,0,0.184],[1.27,0.335,0.099,0,0.173],
      [1.51,0.276,0.062,0,0.194],[1.87,0.224,0.049,0,0.21],[2,0.198,0.046,0,0.21]],0.014,64),hide);
    for (const side of [-1,1]) {
      sweep(group,hide,[[side*0.157,1.98,0.22],[side*0.176,2.16,0.144],
        [side*0.168,2.23,-0.012],[side*0.144,2.08,-0.17]],[0.027,0.03,0.027,0.017]);
      for (const y of [1.44,1.96]) oval(group,gold,side*0.142,y,0.256,0.021,0.021,0.015);
    }
    mesh(group,loft([[1.12,0.137,0.037],[1.15,0.17,0.052],[1.31,0.165,0.061]],0.005),hide,0,0,0.254);
  }
  if (def.prop === 'hammer') {
    mesh(grip,new THREE.CylinderGeometry(0.031,0.045,0.69,16),leather,0.48,1.22,0.16);
    mesh(grip,new THREE.BoxGeometry(0.18,0.17,0.43),steel,0.48,1.54,0.16);
    mesh(grip,new THREE.BoxGeometry(0.19,0.18,0.075),gold,0.48,1.54,0.16);
    batchParts(grip);
  }
  if (def.prop === 'basket') {
    mesh(group, loft([[0, 0, 0], [0.01, 0.2, 0.17], [0.44, 0.29, 0.21], [0.46, 0.3, 0.22],
      [0.46, 0.27, 0.19], [0.04, 0.18, 0.14]], 0.024), trim, 0, 1.35, -0.36);
  }
  if (['TRAINING MASTER', 'GATE GUARD', 'RYUJIN'].includes(def.name)) {
    sweep(group, leather, [[-0.328, 1.23, -0.71], [-0.35, 1.35, -0.19], [-0.371, 1.54, 0.42]], [0.026, 0.042, 0.046]);
    oval(group, gold, -0.371, 1.54, 0.42, 0.092, 0.092, 0.017);
    sweep(group, trim, [[-0.371, 1.54, 0.42], [-0.38, 1.65, 0.75]], [0.035, 0.032]);
  }
  return grip.children.length ? grip : null;
}

export function buildVillager(def) {
  const group = new THREE.Group();
  const child = def.name === 'CHILD';
  const armored = ['GATE GUARD', 'RYUJIN', 'TRAINING MASTER'].includes(def.name);
  const robe = new THREE.MeshStandardMaterial({ ...silk, color: def.robe, roughness: 0.86 });
  const trim = new THREE.MeshStandardMaterial({ ...silk, color: def.accent, roughness: 0.67 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb97c5b, roughness: 0.68 });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x292933, ...silk });
  group.name = def.name;
  const head = addPortrait(group, def, child);
  mesh(group, loft([[1.29, 0.31, 0.207], [1.46, 0.268, 0.196], [1.64, 0.266, 0.18],
    [1.77, 0.293, 0.204], [1.95, 0.335, 0.224], [2.084, 0.354, 0.198],
    [2.16, 0.315, 0.16], [2.225, 0.162, 0.142], [2.28, 0.123, 0.12]], 0.021, 64), robe);
  mesh(group, loft([[2.18, 0.097, 0.09], [2.33, 0.081, 0.076], [2.41, 0.072, 0.07]]), skin);
  mesh(group, loft([[2.11, 0.218, 0.178], [2.19, 0.182, 0.159], [2.315, 0.14, 0.136],
    [2.32, 0.108, 0.1]]), trim);
  for (const side of [-1, 1]) {
    sweep(group, trim, [[side * 0.105, 2.3, 0.093], [side * 0.15, 2.16, 0.16], [0, 1.97, 0.218],
      [-side * 0.142, 1.78, 0.172], [-side * 0.211, 1.53, 0.105]], [0.029, 0.036, 0.035, 0.032, 0.02]);
  }
  mesh(group, loft([[1.39, 0.301, 0.208], [1.41, 0.304, 0.213], [1.586, 0.287, 0.201],
    [1.6, 0.283, 0.194]], 0.008), trim);
  for (const y of [1.46, 1.505]) {
    mesh(group, loft([[y, 0.304, 0.217], [y + 0.03, 0.305, 0.218]]), leather);
  }
  oval(group, gold, 0, 1.5, 0.218, 0.073, 0.071, 0.022);
  oval(group, robe, 0, 1.5, 0.234, 0.052, 0.052, 0.016);
  const grip = equipment(group, def, trim);
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.313, 2.062, 0);
    arm.rotation.z = s * 0.17;
    group.add(arm);
    arms.push(arm);
    mesh(arm, loft([[-0.84, 0.095, 0.108, 0, 0.076], [-0.77, 0.117, 0.118, 0, 0.065],
      [-0.56, 0.143, 0.146, 0, 0.022], [-0.47, 0.137, 0.164], [-0.398, 0.148, 0.15],
      [-0.21, 0.13, 0.14], [-0.02, 0.146, 0.152], [0.07, 0.106, 0.122], [0.116, 0, 0]], 0.05), robe);
    mesh(arm, loft([[-0.862, 0.106, 0.119], [-0.778, 0.13, 0.137]]), trim, 0, 0, 0.071);
    hand(arm, skin, s);
    if (armored) {
      for (let j = 0; j < 4; j++) {
        const y = 0.095 - j * 0.092;
        const w = j === 0 ? 0.158 : 0.202;
        mesh(arm, loft([[y - 0.112, w, w], [y, w * 0.93, w * 0.93],
          [y + 0.05, 0.06, 0.06], [y + 0.056, 0, 0]]), steel);
        mesh(arm, loft([[y - 0.115, w + 0.003, w + 0.003], [y - 0.1, w + 0.003, w + 0.003]]), gold);
        for (let i = -1; i <= 1; i++) oval(arm, gold, 0.085 * i, y - 0.067, w - 0.024 * Math.abs(i), 0.012, 0.012, 0.012);
      }
    }
    batchParts(arm);
    const leg = new THREE.Group();
    leg.position.set(s * 0.145, 1.37, 0);
    group.add(leg);
    legs.push(leg);
    mesh(leg, loft([[-1.26, 0.071, 0.09], [-1.1, 0.083, 0.097], [-0.87, 0.106, 0.115],
      [-0.68, 0.12, 0.134], [-0.45, 0.145, 0.151], [0, 0.153, 0.17]], 0.045), trousers);
    mesh(leg, loft([[-0.774, 0.159, 0.194], [-0.66, 0.168, 0.19], [-0.29, 0.176, 0.214],
      [-0.048, 0.168, 0.217], [0.04, 0.141, 0.179]], 0.06, 56), robe);
    mesh(leg, loft([[-0.797, 0.17, 0.206], [-0.74, 0.173, 0.21]], 0.06, 56), trim);
    mesh(leg, loft([[-1.3, 0.088, 0.101], [-1.13, 0.085, 0.106], [-0.94, 0.112, 0.125],
      [-0.924, 0.118, 0.13]]), leather);
    oval(leg, leather, 0, -1.28, 0.066, 0.106, 0.089, 0.193);
    oval(leg, steel, 0, -1.337, 0.068, 0.111, 0.032, 0.204);
    batchParts(leg);
  }
  batchParts(group);
  bindActor(group, { head, arms, legs, grip });
  const scale = def.scale ?? 1;
  group.scale.set(scale*(def.build ?? 1),scale,scale);
  group.rotation.y = def.facing ?? 0;
  return { group };
}
