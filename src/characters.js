import {styleHead,sisterHabit,smithGear,wolfGear,sleeves,paws,sisterProps} from './costumes.js';
import {addCaelHair} from './caelHair.js';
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
  if (elder && !def.smith) {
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
  if(def.hero || def.name==='SISTER') head.getObjectByName('Hair').visible=false;
  if(def.hero){
    head.scale.set(1.26,1.06,1.14);
    head.position.y=2.49;
    addCaelHair(head);
    head.getObjectByName('Eye').visible=false;
    head.getObjectByName('Brow').visible=false;
    const dark=new THREE.MeshStandardMaterial({color:0x201816,roughness:0.58});
    const ivory=new THREE.MeshStandardMaterial({color:0xfff5e6});
    const glint=new THREE.MeshBasicMaterial({color:0xffffff});
    const eyes=new THREE.Group();
    eyes.position.y=-0.014;
    head.add(eyes);
    faces.get(group).eyes=eyes;
    for(const side of [-1,1]){
      const eye=new THREE.Group();
      eye.position.set(side*0.056,0,0.182);
      eye.rotation.y=side*0.19;
      eyes.add(eye);
      oval(eye,ivory,0,0,0,0.032,0.016,0.01);
      oval(eye,dark,0,0,0.008,0.014,0.015,0.005);
      oval(eye,glint,-0.005,0.005,0.013,0.0038,0.0038,0.002);
      sweep(eye,dark,[[-side*0.032,0,0],[-side*0.011,0.014,0.01],
        [side*0.014,0.015,0.009],[side*0.037,0.011,0]],[0.001,0.003,0.004,0.001]);
      sweep(head,dark,[[side*0.019,0.013,0.196],[side*0.051,0.024,0.193],
        [side*0.079,0.028,0.182],[side*0.101,0.021,0.162]],[0.004,0.006,0.005,0.001]);
    }
  }
  if(def.smith || def.name==='SISTER' || def.kind==='wolf')styleHead(head,faces.get(group),def);
  if(def.kind==='fox'){
    const fur=new THREE.MeshStandardMaterial({...silk,color:0xb55425});
    for(const s of [-1,1]){
      mesh(head,loft([[0.15,0.115,0.085],[0.32,0.089,0.066,s*0.03],[0.55,0.001,0.001,s*0.1]]),fur,s*0.142,0,-0.055);
      oval(head,fur,s*0.146,-0.078,0.114,0.09,0.12,0.083);
      oval(head,fur,s*0.05,-0.102,0.218,0.093,0.074,0.115);
    }
    oval(head,leather,0,-0.074,0.315,0.061,0.038,0.045);
  }
  if(def.kind==='stag') for(const s of [-1,1]){
    sweep(head,gold,[[s*0.13,0.21,0],[s*0.26,0.43,0],[s*0.38,0.57,-0.12],[s*0.34,0.8,-0.16]],[0.055,0.036,0.025,0.002]);
    for(let j=0;j<2;j++) sweep(head,gold,[[s*(0.26+j*0.08),0.44+j*0.1,-0.078],[s*(0.17+j*0.34),0.64+j*0.09,0]],[0.031,0.001]);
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
  if(face.eyes)face.eyes.scale.y=1-0.98*blink;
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
      if(def.name==='SISTER'){
        mesh(grip,new THREE.BoxGeometry(0.035,0.329,0.032),gold,0.472,h+0.067,0.15);
        mesh(grip,new THREE.BoxGeometry(0.314,0.035,0.032),gold,0.472,h+0.067,0.15);
      }else oval(grip, trim, 0.472, h + 0.067, 0.15, 0.047, 0.07, 0.04);
    }
    batchParts(grip);
  }
  if (def.apron) {
    // A fitted bib, tapered skirt, tool loops and hammered rivets follow the torso rig.
    const hide=def.smith?leather:trim;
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
    mesh(grip,new THREE.CylinderGeometry(0.031,0.045,0.69,16),leather,0.458,1.193,0.09);
    mesh(grip,new THREE.BoxGeometry(0.205,0.191,0.43),steel,0.458,1.513,0.09);
    mesh(grip,new THREE.BoxGeometry(0.19,0.18,0.075),gold,0.458,1.513,0.09);
    mesh(grip,new THREE.TorusGeometry(0.057,0.009,8,20),gold,0.458,1.513,0.306);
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
  const nun=def.name==='SISTER';
  const wolf=def.kind==='wolf';
  if(nun) def={...def,robe:0x24263f,accent:0xfff9ea,portrait:'healer',prop:'staff'};
  if(wolf) def={...def,robe:0x30313e,accent:0x5d4938};
  if(def.smith) def={...def,robe:0x987955,accent:0x563624,portrait:'guide'};
  const group = new THREE.Group();
  const child = def.name === 'CHILD';
  const armored = ['GATE GUARD', 'RYUJIN', 'TRAINING MASTER'].includes(def.name);
  const robe = new THREE.MeshStandardMaterial({ ...silk, color: def.robe, roughness: 0.86 });
  const trim = new THREE.MeshStandardMaterial({ ...silk, color: def.accent, roughness: 0.67 });
  const skin = new THREE.MeshStandardMaterial({ color: wolf?0x74767b:nun?0xe9bb9c:0xb97c5b, roughness: 0.68 });
  const trousers = new THREE.MeshStandardMaterial({ color: wolf?0x655744:def.hero ? 0x342e29 : 0x292933, ...silk });
  const shirt = def.hero ? new THREE.MeshStandardMaterial({...silk,color:0xe5cda4}) : robe;
  group.name = def.name;
  const head = addPortrait(group, def, child);
  if(nun)sisterHabit(group);
  if(wolf)wolfGear(group);
  if(def.smith)smithGear(group);
  if(def.hero){
    mesh(group,loft([[2.015,0.475,0.264],[2.11,0.44,0.25],[2.205,0.299,0.215],[2.265,0.193,0.164]],0.036,96),trim);
    // Linen inset, crossed ties and the leather bandolier follow the torso bones.
    mesh(group,loft([[1.07,0.119,0.049,0,0.218],[1.45,0.091,0.035,0,0.182],
      [1.7,0.083,0.038,0,0.18],[1.94,0.08,0.047,0,0.215],[2.04,0.1,0.03,0,0.25]]),shirt);
    for(const side of [-1,1]){
      for(const y of [1.82,1.89]){
        sweep(group,leather,[[side*0.052,y,0.248],[0,y+0.034,0.266],[-side*0.052,y+0.068,0.265]],
          [0.008,0.009,0.008]);
      }
      for(const y of [1.62,1.75,1.87]){
        const z=y<1.8?0.188:0.218;
        oval(group,leather,side*0.112,y,z,0.048,0.018,0.024);
        oval(group,gold,side*0.127,y,z+0.022,0.009,0.009,0.006);
      }
    }
    sweep(group,leather,[[-0.26,2.125,0.184],[-0.17,1.96,0.252],[0,1.715,0.235],
      [0.18,1.49,0.2],[0.297,1.36,0.145]],[0.047,0.039,0.038,0.04,0.042]);
    mesh(group,new THREE.TorusGeometry(0.061,0.012,8,32),gold,0.153,2.088,0.254);
    oval(group,gold,0.153,2.088,0.256,0.079,0.01,0.012);
    oval(group,leather,0.315,1.264,0.113,0.159,0.19,0.105);
    oval(group,trim,0.315,1.317,0.187,0.154,0.096,0.047);
    oval(group,leather,-0.302,1.373,0.092,0.102,0.118,0.093);
    oval(group,leather,0.28,1.38,0.146,0.127,0.134,0.08);
    oval(group,gold,0.28,1.415,0.225,0.024,0.024,0.011);
    mesh(group,loft([[1.02,0.368,0.271],[1.24,0.333,0.231],[1.455,0.295,0.213]],0.035,90),robe);
  }
  mesh(group, loft([[1.29, 0.31, 0.207], [1.46, 0.268, 0.196], [1.64, 0.266, 0.18],
    [1.77, 0.293, 0.204], [1.95, 0.335, 0.224], [2.084, 0.354, 0.198],
    [2.16, 0.315, 0.16], [2.225, 0.162, 0.142], [2.28, 0.123, 0.12]], 0.021, 64), robe);
  mesh(group, loft([[2.18, 0.097, 0.09], [2.33, 0.081, 0.076], [2.41, 0.072, 0.07]]), skin);
  mesh(group, loft([[2.11, 0.218, 0.178], [2.19, 0.182, 0.159], [2.315, 0.14, 0.136],
    [2.32, 0.108, 0.1]]), trim);
  if(!def.hero && !nun && !wolf && !def.smith) for (const side of [-1, 1]) {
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
    if(def.smith || wolf)sleeves(arm,def,skin);
    else mesh(arm, loft([[-0.84, 0.095, 0.108, 0, 0.076], [-0.77, 0.117, 0.118, 0, 0.065],
      [-0.56, 0.143, 0.146, 0, 0.022], [-0.47, 0.137, 0.164], [-0.398, 0.148, 0.15],
      [-0.21, 0.13, 0.14], [-0.02, 0.146, 0.152], [0.07, 0.106, 0.122], [0.116, 0, 0]], 0.05), shirt);
    if(def.hero){
      mesh(arm,loft([[-0.846,0.117,0.123,0,0.073],[-0.64,0.15,0.159,0,0.04]]),leather);
      oval(arm,leather,0,0.014,0,0.168,0.134,0.173);
    }
    if(nun)sleeves(arm,def,skin);
    else if(!wolf && !def.smith)mesh(arm, loft([[-0.862, 0.106, 0.119], [-0.778, 0.13, 0.137]]), trim, 0, 0, 0.071);
    if(def.smith && s===1){
      oval(arm,leather,0,-0.941,0.082,0.087,0.116,0.104);
      for(let i=0;i<4;i++)oval(arm,skin,-0.062,-0.89-i*0.036,0.105,0.044,0.023,0.069);
    }else if(!def.hero)hand(arm, skin, s);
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
    if(!def.hero && !nun && !wolf && !def.smith) mesh(leg, loft([[-0.774, 0.159, 0.194], [-0.66, 0.168, 0.19], [-0.29, 0.176, 0.214],
      [-0.048, 0.168, 0.217], [0.04, 0.141, 0.179]], 0.06, 56), robe);
    if(!def.hero && !nun && !wolf && !def.smith) mesh(leg, loft([[-0.797, 0.17, 0.206], [-0.74, 0.173, 0.21]], 0.06, 56), trim);
    mesh(leg, loft([[-1.3, 0.088, 0.101], [-1.13, 0.085, 0.106], [-0.94, 0.112, 0.125],
      [-0.924, 0.118, 0.13]]), leather);
    if(def.hero){
      mesh(leg,loft([[-0.99,0.124,0.138],[-0.88,0.138,0.155]]),leather);
      for(const turn of [-1,1]){
        mesh(leg,new THREE.TorusGeometry(0.109,0.015,8,32),trim,0,-1.091,0)
          .rotation.set(Math.PI/2,turn*0.49,0);
      }
    }
    if(wolf)paws(leg);
    else oval(leg, leather, 0, -1.28, 0.066, 0.106, 0.089, 0.193);
    if(def.smith)oval(leg,steel,0,-1.283,0.165,0.112,0.089,0.122);
    if(!wolf)oval(leg, steel, 0, -1.337, 0.068, 0.111, 0.032, 0.204);
    batchParts(leg);
  }
  batchParts(group);
  bindActor(group, { head, arms, legs, grip });
  if(def.hero)for(const side of [-1,1]){
    const open=new THREE.Group();
    open.name=side===1?'OpenHand':'SupportHand';
    hand(open,skin,side);
    batchParts(open);
    open.position.set(side*.02,.821,-.076);
    group.getObjectByName(side===1?'Wrist.L':'Wrist.R').add(open);
    open.userData.skin=skin;
  }
  if(nun)sisterProps(group);
  const scale = def.scale ?? 1;
  group.scale.set(scale*(def.build ?? 1),scale,scale);
  group.rotation.y = def.facing ?? 0;
  return { group };
}
