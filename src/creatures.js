import * as THREE from 'three';
import { batchParts, gold, leather, loft, mesh, oval, scales, sweep } from './modeling.js';
import { bindActor } from './rig.js';

const ivory = new THREE.MeshStandardMaterial({ color: 0xead5a6, roughness: 0.39 });
const horn = new THREE.MeshStandardMaterial({ color: 0x372224, roughness: 0.48, normalMap: scales.normalMap });
const mouth = new THREE.MeshStandardMaterial({ color: 0x390f19, roughness: 0.43 });
const pupil = new THREE.MeshStandardMaterial({ color: 0x100804, roughness: 0.24 });
const flame = new THREE.MeshStandardMaterial({ color: 0xffb52d, emissive: 0xff6908, emissiveIntensity: 3.7 });

function morph(part, name, deform) {
  const pos = part.geometry.attributes.position;
  const target = pos.clone();
  target.name = name;
  for (let i = 0; i < pos.count; i++) {
    target.setXYZ(i, ...deform(pos.getX(i), pos.getY(i), pos.getZ(i)));
  }
  part.geometry.morphAttributes.position = [target];
  part.updateMorphTargets();
}

export function buildImp() {
  const imp = new THREE.Group();
  imp.name = 'ForestImp';
  const skin = new THREE.MeshStandardMaterial({ color: 0x65734a, ...scales, roughness: 0.82 });
  const ridge = new THREE.MeshStandardMaterial({ color: 0x344a3c, ...scales });
  const body = mesh(imp, loft([[0.56, 0, 0], [0.67, 0.28, 0.24], [0.84, 0.31, 0.26],
    [1.02, 0.24, 0.222], [1.27, 0.354, 0.29, 0, -0.04], [1.47, 0.51, 0.342, 0, -0.03],
    [1.62, 0.42, 0.28], [1.73, 0.25, 0.26, 0, 0.09], [1.8, 0, 0]], 0.012, 48), skin);
  body.name = 'Chest';
  morph(body, 'Inhale', (x, y, z) => [x * (1 + 0.04 * y), y * 1.012, z * (1 + 0.07 * y)]);
  mesh(imp, loft([[0.81, 0.324, 0.27], [0.93, 0.299, 0.27], [0.96, 0.285, 0.25]]), leather);
  oval(imp, gold, 0, 0.9, 0.254, 0.086, 0.085, 0.034);
  const head = new THREE.Group();
  head.name = 'Mask';
  head.position.set(0, 1.78, 0.236);
  imp.add(head);
  mesh(head, loft([[-0.323, 0, 0, 0, 0.15], [-0.27, 0.174, 0.221, 0, 0.095],
    [-0.12, 0.239, 0.24, 0, 0.084], [-0.028, 0.314, 0.27],
    [0.15, 0.322, 0.285], [0.25, 0.257, 0.221], [0.324, 0, 0]]), skin);
  oval(head, mouth, 0, -0.157, 0.317, 0.162, 0.04, 0.025);
  oval(head, ridge, 0, -0.033, 0.313, 0.078, 0.115, 0.088);
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(), leg = new THREE.Group();
    arms.push(arm);
    legs.push(leg);
    imp.add(arm, leg);
    sweep(head, horn, [[s * 0.202, 0.18, 0], [s * 0.34, 0.299, -0.075],
      [s * 0.365, 0.46, -0.251], [s * 0.284, 0.60, -0.31]], [0.113, 0.094, 0.049, 0.001], 16);
    sweep(head, ridge, [[s * 0.24, 0.02, 0], [s * 0.413, 0.054, -0.055],
      [s * 0.58, 0.175, -0.126]], [0.126, 0.074, 0.001]);
    oval(head, pupil, s * 0.14, 0.039, 0.244, 0.111, 0.074, 0.053).rotation.z = s * 0.33;
    oval(head, flame, s * 0.132, 0.037, 0.283, 0.072, 0.033, 0.032).rotation.z = s * 0.33;
    oval(head, pupil, s * 0.129, 0.037, 0.314, 0.007, 0.028, 0.006);
    sweep(head, ridge, [[s * 0.007, 0.042, 0.283], [s * 0.111, 0.102, 0.276],
      [s * 0.28, 0.151, 0.188]], [0.031, 0.061, 0.023]);
    sweep(head, ivory, [[s * 0.12, -0.218, 0.299], [s * 0.146, -0.168, 0.365],
      [s * 0.153, -0.065, 0.384]], [0.034, 0.029, 0.001]);
    oval(imp, skin, s * 0.195, 1.424, 0.202, 0.228, 0.156, 0.117);
    sweep(leg, skin, [[s * 0.18, 0.76, 0], [s * 0.326, 0.496, 0.13],
      [s * 0.353, 0.246, -0.122], [s * 0.339, 0.081, 0.063]], [0.198, 0.151, 0.082, 0.087], 18, 24);
    oval(leg, ridge, s * 0.33, 0.084, 0.103, 0.14, 0.085, 0.196);
    sweep(arm, skin, [[s * 0.375, 1.49, 0], [s * 0.58, 1.3, -0.047],
      [s * 0.661, 1.1, -0.056], [s * 0.69, 0.879, 0.087], [s * 0.641, 0.681, 0.203]],
      [0.195, 0.17, 0.124, 0.146, 0.081], 18, 24);
    oval(arm, ridge, s * 0.642, 0.663, 0.21, 0.115, 0.146, 0.124);
    for (let j = -1; j <= 1; j++) {
      const x = s * (0.638 + 0.07 * j);
      sweep(arm, horn, [[x, 0.62, 0.224], [x, 0.48, 0.31], [x - s * 0.035, 0.408, 0.26]], [0.047, 0.033, 0.002]);
      sweep(imp, horn, [[s * 0.46, 1.542, j * 0.107], [s * 0.599, 1.676, j * 0.153 - 0.061],
        [s * 0.678, 1.734, j * 0.171 - 0.18]], [0.087, 0.044, 0.001]);
    }
  }
  batchParts(head);
  batchParts(imp);
  bindActor(imp, { head, arms, legs, imp: true });
  return imp;
}

export function animateImp(model, time, attack) {
  model.getObjectByName('Chest').morphTargetInfluences[0] = 0.5 + 0.5 * Math.sin(time * 3.3);
  model.getObjectByName('Mask').rotation.x = 0.056 * Math.sin(time * 2.4) + 0.27 * attack;
}

function sculptHead(skin) {
  const head = new THREE.Bone();
  head.name = 'Skull';
  const mane = new THREE.MeshStandardMaterial({ color: 0x7a2515, roughness: 0.66, ...scales });
  const snout = mesh(head, loft([[-1.22, 0.2, 0.24], [-0.96, 0.81, 0.73], [-0.62, 1.04, 0.89],
    [-0.16, 1.12, 0.98], [0.28, 1.04, 0.88], [0.61, 0.935, 0.709],
    [0.932, 0.68, 0.512], [1.28, 0.535, 0.381, 0, 0.139],
    [1.66, 0.552, 0.354, 0, 0.18], [1.96, 0.614, 0.37, 0, 0.14],
    [2.14, 0.481, 0.29, 0, 0.145], [2.26, 0, 0, 0, 0.19]], 0.014, 72), skin);
  snout.rotation.x = Math.PI / 2;
  morph(snout, 'Snarl', (x, y, z) => {
    const raise = THREE.MathUtils.smoothstep(y, 0.82, 2.21);
    return [x * (1 + raise * 0.08), y, z - 0.135 * raise];
  });
  const jaw = new THREE.Bone();
  jaw.name = 'Jaw';
  jaw.position.set(0, -0.566, 0.46);
  head.add(jaw);
  const lower = mesh(jaw, loft([[-0.1, 0.62, 0.23], [0.254, 0.59, 0.231],
    [0.72, 0.49, 0.171], [1.36, 0.45, 0.174], [1.603, 0.321, 0.141], [1.69, 0, 0]]), gold, 0, -0.208, 0);
  lower.rotation.x = Math.PI / 2;
  oval(jaw, mouth, 0, -0.067, 0.85, 0.47, 0.108, 0.796);
  oval(jaw, mane, 0, 0.009, 0.934, 0.29, 0.073, 0.591);
  oval(head, mouth, 0, -0.459, 1.465, 0.51, 0.107, 0.746);
  const eyes = [];
  const whiskers = [];
  for (const s of [-1, 1]) {
    // Branched antlers, sweeping cheek fins and a layered mane.
    sweep(head, gold, [[0.53*s,0.62,-0.18],[0.74*s,1.15,-0.51],[0.946*s,1.58,-1.17],
      [1.16*s,1.85,-1.83],[1.49*s,2.16,-2.42]], [0.24,0.178,0.121,0.087,0.001], 18, 32);
    sweep(head, gold, [[0.79*s,1.26,-0.72],[0.71*s,1.76,-0.89],[0.582*s,2.13,-1.35]], [0.121,0.084,0.001], 14);
    sweep(head, gold, [[1.028*s,1.677,-1.402],[1.452*s,1.763,-1.6],[1.82*s,1.86,-1.98]], [0.11,0.065,0.002], 14);
    for (let i = 0; i < 12; i++) {
      const a = (i / 11 - 0.54) * 2.85;
      const x = Math.cos(a) * s, y = Math.sin(a);
      const reach = 1.57 + 0.29 * Math.cos(i * 3.9);
      sweep(head, i % 4 === 1 ? gold : mane, [[x * 0.81,y * 0.71,0.04],
        [x * 1.191,y * 1.05,-0.44],[x * reach,y * 1.34,-1.09],
        [x * (reach + 0.15),y * 1.42 + 0.25,-1.87 - 0.4 * Math.sin(i)]],
        [0.214,0.246,0.135,0.003], 12, 18);
    }
    oval(head, horn, 0.675*s,0.206,0.743,0.35,0.235,0.188).rotation.z = s * 0.31;
    const eye = new THREE.Group();
    eye.position.set(0.652*s,0.21,0.855);
    eye.rotation.z = s * 0.29;
    head.add(eye);
    eyes.push(eye);
    oval(eye, flame, 0,0,0,0.203,0.115,0.121);
    oval(eye, pupil, -s * 0.038,0,0.112,0.031,0.107,0.021);
    oval(eye, ivory, -s * 0.077,0.038,0.113,0.019,0.018,0.012);
    sweep(head, gold, [[0.241*s,0.239,0.964],[0.562*s,0.412,0.922],[0.991*s,0.572,0.543],
      [1.52*s,0.752,-0.309]], [0.039,0.122,0.147,0.004], 16, 24);
    sweep(head, skin, [[0.491*s,-0.36,1.44],[0.691*s,-0.218,0.97],[0.99*s,-0.15,0.57],
      [1.315*s,0.018,0.04]], [0.07,0.168,0.19,0.007], 16);
    oval(head, horn, 0.272*s,0.062,2.014,0.231,0.127,0.204);
    oval(head, pupil, 0.271*s,0.117,2.142,0.127,0.077,0.11);
    const whisker = new THREE.Bone();
    whisker.name = s < 0 ? 'Whisker.R' : 'Whisker.L';
    whisker.position.set(0.51*s, -0.239, 1.933);
    head.add(whisker);
    whiskers.push(whisker);
    sweep(whisker, gold, [[0,0,0],[0.613*s,0.072,0.24],[1.38*s,0.36,0.129],
      [2.25*s,0.066,-0.519],[2.88*s,-0.32,-1.61],[3.16*s,0.312,-2.393]],
      [0.062,0.046,0.031,0.022,0.013,0.001], 10, 52);
    for (let i = 0; i < 7; i++) {
      const z = 0.89 + i * 0.18;
      const x = (0.473 - i * 0.018) * s;
      const length = i === 5 ? 0.427 : 0.197 + 0.052 * Math.sin(i * 4);
      sweep(head, ivory, [[x,-0.428,z],[x,-0.54,z],[x*0.95,-0.47-length,z-0.04]], [0.091,0.067,0.002], 10, 8);
      sweep(jaw, ivory, [[x,-0.11,z-0.479],[x,0.021,z-0.47],[x,0.109,z-0.482]], [0.069,0.044,0.001], 10, 8);
    }
    for (let i = 0; i < 5; i++) {
      sweep(jaw, i % 2 ? mane : gold, [[s*i*0.063,-0.322,1.27],[s*i*0.109,-0.62,1.167],
        [s*i*0.116,-0.893,0.815],[s*i*0.14,-1.504+i*0.127,0.842]], [0.107,0.084,0.045,0.001]);
    }
  }
  batchParts(head);
  batchParts(jaw);
  head.scale.setScalar(1.55);
  function animate(t, roar) {
    jaw.rotation.x = 0.136 + 0.053 * Math.sin(t * 2.4) + roar * 0.51;
    snout.morphTargetInfluences[0] = roar;
    for (const eye of eyes) eye.scale.y = 1 - 0.96 * Math.max(0, 1 - Math.abs((t % 5) - 0.22) / 0.14);
    whiskers.forEach((whisker, i) => { whisker.rotation.x = 0.16 * Math.sin(t * 1.72 + i); });
  }
  return { head, animate };
}

// Bake a separate copy of the dragon sculpt into a static carving. The
// four gate guardians share this geometry without touching Ryu's live rig.
export function carveGuardian(stone, basalt, gilding) {
  const statue = new THREE.Group();
  const { head } = sculptHead(stone);
  head.position.set(0, 3.38, 0.26);
  head.scale.setScalar(0.57);
  head.rotation.x = 0.12;
  head.updateMatrixWorld(true);
  head.traverse(part => {
    if (!part.isMesh) return;
    const material = part.material;
    const finish = material === gold ? gilding :
      [horn, pupil, mouth].includes(material) ? basalt : material === flame ? flame : stone;
    const geometry = part.geometry;
    geometry.morphAttributes = {};
    geometry.applyMatrix4(part.matrixWorld);
    mesh(statue, geometry, finish);
  });
  const coil = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28, a = 3 * Math.PI * t;
    const r = 0.94 - 0.45 * t;
    coil.push([r * Math.sin(a), 0.89 + 1.44 * t, r * Math.cos(a)]);
    if (i > 4) {
      const spine = mesh(statue, new THREE.ConeGeometry(0.12, 0.43, 7), basalt,
        (r + 0.32) * Math.sin(a), 1.14 + 1.44 * t, (r + 0.32) * Math.cos(a));
      spine.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),
        new THREE.Vector3(Math.sin(a),0.72,Math.cos(a)).normalize());
    }
  }
  coil.push([0,2.88,-0.37],[0,3.37,0.26]);
  sweep(statue, stone, coil, [0.05,0.28,0.39,0.46,0.47], 18, 116);
  for (const [y,r,h,finish] of [[0.68,1.24,0.19,stone],[0.79,1.14,0.07,gilding],[1.41,0.53,1.34,basalt]]) {
    mesh(statue, new THREE.CylinderGeometry(r,r,h,16),finish,0,y,0);
  }
  batchParts(statue);
  return statue;
}

export function buildDragon(count = 32) {
  const skin = new THREE.MeshStandardMaterial({
    color: 0xad3023, roughness: 0.54, metalness: 0.17, ...scales, emissive: 0xea3210, emissiveIntensity: 0.02
  });
  const { head, animate } = sculptHead(skin);
  const group = new THREE.Group();
  group.add(head);
  const segs = Array.from({ length: count }, () => ({ position: new THREE.Vector3() }));
  const bones = Array.from({ length: count }, (_, index) => {
    const bone = new THREE.Bone();
    bone.name = 'Spine.' + index;
    bone.position.z = index;
    group.add(bone);
    return bone;
  });
  const sides = 48;
  const geometry = new THREE.PlaneGeometry(1, 1, sides, (count - 1) * 2);
  const { position, normal, uv } = geometry.attributes;
  const joints = new THREE.Uint16BufferAttribute(new Uint16Array(position.count * 4), 4);
  const weights = new THREE.Float32BufferAttribute(new Float32Array(position.count * 4), 4);
  for (let i = 0; i < position.count; i++) {
    const z = Math.floor(i / (sides + 1)) / 2;
    const angle = -uv.getX(i) * 2 * Math.PI;
    position.setXYZ(i, Math.sin(angle), -Math.cos(angle), z);
    normal.setXYZ(i, Math.sin(angle), -Math.cos(angle), 0);
    uv.setY(i, 4 * uv.getY(i));
    joints.setXYZW(i, Math.floor(z), Math.ceil(z), 0, 0);
    const blend = z - Math.floor(z);
    weights.setXYZW(i, 1 - blend, blend, 0, 0);
  }
  geometry.setAttribute('skinIndex', joints);
  geometry.setAttribute('skinWeight', weights);
  const body = new THREE.SkinnedMesh(geometry, skin);
  group.add(body);
  group.updateMatrixWorld(true);
  body.bind(new THREE.Skeleton(bones));
  body.castShadow = body.receiveShadow = true;
  body.frustumCulled = false;
  const spines = new THREE.InstancedMesh(new THREE.ConeGeometry(0.19, 1.07, 12).rotateX(-0.55).translate(0, 1.19, -0.17), gold, count);
  const plates = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 12).scale(0.776,0.286,0.69).translate(0,-0.759,0), gold, count);
  for (const row of [spines, plates]) {
    row.castShadow = row.receiveShadow = true;
    row.frustumCulled = false;
    row.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(row);
  }
  const tangent = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  const matrix = new THREE.Matrix4(), size = new THREE.Vector3();
  const forward = new THREE.Vector3(), neck = new THREE.Vector3();
  const path = segs.map(() => new THREE.Vector3());
  function update(time, roar, flash) {
    animate(time, roar);
    skin.emissiveIntensity = 0.018 + flash * 4;
    // Transport a local frame down the spine so the ventral plates follow the
    // bending neck even when it becomes vertical during the departure.
    forward.set(0, 0, 1).applyQuaternion(head.quaternion);
    // Turn behind the skull before joining the arched spine.
    for (let i = 0; i < count; i++) {
      const u = (count - 1 - i) / (count - 1);
      neck.copy(head.position).addScaledVector(forward, -0.77 - 16 * u);
      path[i].copy(neck).lerp(segs[i].position, THREE.MathUtils.smoothstep(u, 0, 0.44));
    }
    side.set(forward.z, 0, -forward.x).normalize();
    for (let i = count - 1; i >= 0; i--) {
      const p = path[i];
      const prev = path[Math.max(0, i - 1)];
      const next = path[Math.min(i + 1, count - 1)];
      tangent.subVectors(next, prev).normalize();
      up.crossVectors(tangent, side).normalize();
      side.crossVectors(up, tangent).normalize();
      const t = i / (count - 1);
      const radius = 0.06 + 1.28 * Math.pow(t, 0.58) + 0.45 * Math.sin(Math.PI * t);
      const step = Math.max(0.22, next.distanceTo(prev) * 0.5);
      matrix.makeBasis(side, up, tangent);
      bones[i].quaternion.setFromRotationMatrix(matrix);
      bones[i].position.copy(p);
      bones[i].scale.set(radius, radius, step);
      matrix.scale(size.set(radius, radius, radius)).setPosition(p);
      spines.setMatrixAt(i, matrix);
      matrix.makeBasis(side, up, tangent).scale(size.set(radius, radius, step)).setPosition(p);
      plates.setMatrixAt(i, matrix);
    }
    spines.instanceMatrix.needsUpdate = plates.instanceMatrix.needsUpdate = true;
  }
  return { group, head, segs, update };
}
