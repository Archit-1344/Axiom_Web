import * as THREE from 'three';
import { createSoilMaps, lampMaps } from './surfaces.js';

const surface = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
export const stoneMaps = createSoilMaps('stone');
export const timberMaps = createSoilMaps('cedar');
const tileMaps = createSoilMaps('tile');
export const stone = surface(0xb9b5a4, stoneMaps);
export const cedar = surface(0x673c29, timberMaps);
export const vermilion = surface(0xab3926, timberMaps);
export const brass = surface(0xe5ac51, { metalness: 0.46, roughness: 0.38, emissive: 0x412106 });
export const ink = surface(0x24323a, timberMaps);
export const lamp = surface(0xffb356, { ...lampMaps, emissive: 0xff751a, emissiveIntensity: 3.2 });
export const jade = surface(0x305358, { ...tileMaps, side: THREE.DoubleSide, roughness: 0.57 });
export const slate = surface(0x344054, { ...tileMaps, side: THREE.DoubleSide, roughness: 0.63 });
const box = new THREE.BoxGeometry();
const post = new THREE.CylinderGeometry(1, 1, 1, 12);
const ball = new THREE.SphereGeometry(1, 16, 12);
const ring = new THREE.TorusGeometry(1, 0.055, 6, 48);
const gem = new THREE.OctahedronGeometry(1);
const tip = new THREE.ConeGeometry(1, 1, 10);
const boulder = new THREE.IcosahedronGeometry(1, 0);

// Store one draw per material/shape per landmark, keeping frustum culling local.
export const lanterns=[];
export function kit(parent) {
  const batches = new Map();
  const transform = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  function emit(shape, mat, x, y, z, w, h, d, rotation = 0, tint = 0xffffff) {
    const key = shape.id + '/' + mat.id;
    if (!batches.has(key)) batches.set(key, { shape, mat, parts: [] });
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    if (rotation.isQuaternion) transform.quaternion.copy(rotation);
    else if (Array.isArray(rotation)) transform.rotation.set(...rotation);
    else transform.rotation.set(0, rotation, 0);
    transform.updateMatrix();
    batches.get(key).parts.push([transform.matrix.clone(), new THREE.Color(tint)]);
  }
  const cube = (...args) => emit(box, ...args);
  const pole = (m, x, y, z, r, h) => emit(post, m, x, y, z, r, h, r);
  function beam(mat, a, b, r) {
    const delta = new THREE.Vector3().subVectors(b, a);
    const centre = a.clone().lerp(b, 0.5);
    const len = delta.length();
    if (len < 0.0001) return;
    emit(post, mat, ...centre.toArray(), r, len + 0.015, r,
      new THREE.Quaternion().setFromUnitVectors(up, delta.normalize()));
  }
  function lantern(x, y, z, scale = 1) {
    lanterns.push({parent,position:new THREE.Vector3(x,y,z)});
    const r = scale * 0.37;
    emit(ball, lamp, x, y, z, r, r * 1.32, r);
    for (const s of [-1, 1]) pole(ink, x, y + s * r * 1.16, z, r * 0.6, r * 0.24);
    pole(brass, x, y - r * 1.55, z, r * 0.12, r * 0.65);
    emit(tip, vermilion, x, y - r * 2, z, r * 0.21, r * 0.75, r * 0.21);
  }
  function finish() {
    for (const { shape, mat, parts } of batches.values()) {
      const mesh = new THREE.InstancedMesh(shape, mat, parts.length);
      parts.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, tint);
      });
      mesh.castShadow = mat !== lamp;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
    batches.clear();
  }
  return { emit, cube, pole, beam, lantern, finish, ring, ball, gem, tip, boulder };
}

export const point = (x, y, z) => new THREE.Vector3(x, y, z);

// Four swept roof faces. The corners rise independently of the ridge and the
// UVs follow the tile courses so the relief stays aligned on unequal faces.
export function roof(parent, k, z, y, w, d, rise, topW, topD, material = jade) {
  const pos = [], uv = [], indices = [];
  const n = 32, rows = 10;
  for (const side of [-1, 1]) {
    for (const across of [true, false]) {
      const width = across ? w : d;
      function sample(u, t) {
        const dx = w + (topW - w) * t, dz = d + (topD - d) * t;
        const lift = rise * (0.36 * t + 0.64 * t * t + 0.3 * u ** 6 * (1 - t) ** 3);
        return point(dx * (across ? u : side), y + lift, z + dz * (across ? side : u));
      }
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= n; i++) {
          const u = i * 2 / n - 1, t = j / rows;
          const p = sample(u, t);
          if (i && j) {
            const a = pos.length / 3;
            if (side === (across ? 1 : -1)) indices.push(a-n-2,a-n-1,a, a-n-2,a,a-1);
            else indices.push(a-n-2,a,a-n-1, a-n-2,a-1,a);
          }
          pos.push(...p.toArray());
          uv.push(u * width / 2, t * rise);
          if (!j && i) {
            const prev = sample(u - 2 / n, 0);
            k.beam(vermilion, prev.clone().add(point(0,-0.14,0)), p.clone().add(point(0,-0.14,0)), 0.16);
            k.beam(brass, prev, p, 0.055);
          }
          if (across && j && (i === 0 || i === n)) {
            k.beam(brass, sample(u, t - 1 / rows), p, 0.105);
          }
          if (!j && i % 2 === 0) {
            k.emit(k.ball, brass, p.x, p.y - 0.13, p.z, 0.12, 0.12, 0.12);
          }
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const skin = new THREE.Mesh(geo, material);
  skin.castShadow = skin.receiveShadow = true;
  parent.add(skin);
  k.cube(ink, 0, y + rise - 0.06, z, topW * 2, 0.12, topD * 2);
  if (topD < 0.4) {
    k.cube(brass, 0, y + rise, z, topW * 2 + 0.6, 0.22, topD * 2 + 0.08);
    for (const s of [-1,1]) {
      k.beam(brass, point(s * topW, y + rise, z), point(s * (topW + 0.55), y + rise + 0.52, z), 0.13);
    }
  }
}

// Interlocking brackets carry the cantilever over the porch.
export function brackets(k, xs, y, z) {
  for (const x of xs) {
    for (let i = 0; i < 3; i++) {
      k.cube(i === 1 ? brass : ink, x, y - 0.67 + 0.21 * i, z, 0.78 + i * 0.36, 0.19, 0.74 + i * 0.33);
    }
    for (const s of [-1,1]) {
      k.cube(vermilion, x + s * 0.58, y - 0.55, z, 1.08, 0.18, 0.43, [0,0,s * 0.6]);
    }
    k.pole(brass, x, 0.77, z, 0.47, 0.13);
  }
}

export function sanctuary(parent, chief = false) {
  const k = kit(parent);
  const z = chief ? -1.3 : 0;
  const front = chief ? 3.4 : 4.5;
  const eave = chief ? 5.84 : 5.63;
  const tile = chief ? slate : jade;
  roof(parent, k, z, eave, 9.6, 7.15, 1.82, 3.45, 2.94, tile);
  roof(parent, k, z, eave + 3.4, 5.25, 4.45, 2.22, 1.85, 0.18, tile);
  k.cube(cedar, 0, eave + 2.55, z, 6.8, 1.65, 5.74);
  for (const s of [-1,1]) {
    for (let i = -3; i <= 3; i++) {
      k.cube(lamp, i * 0.9, eave + 2.58, z + s * 2.88, 0.77, 1.16, 0.055);
    }
    k.cube(brass, 0, eave + 3.26, z + s * 2.9, 6.99, 0.08, 0.14);
    for (let i = -2; i <= 2; i++) {
      k.cube(lamp, s * 3.41, eave + 2.58, z + i, 0.06, 1.14, 0.84);
    }
    for (const x of [2.8, 6.45]) {
      k.pole(ink, x * s, 4.95, front + 1.5, 0.026, (eave - 4.95) * 2);
      k.lantern(x * s, 4.16, front + 1.5, 1.18);
    }
    for (let j = 0; j < 6; j++) {
      k.cube(cedar, s * 6.58, 2.7, z - 3.8 + j * 1.5, 0.2, 5, 0.2);
    }
    for (const y of [0.6, 1.1, 4.6]) k.cube(cedar, s * 6.61, y, z, 0.23, 0.12, 8.6);
  }
  for (let i = -10; i <= 10; i++) {
    k.cube(ink, i * 0.77, eave - 0.14, z + 5.65, 0.16, 0.23, 2.8);
  }
  brackets(k, chief ? [-7,-3.5,3.5,7] : [-6,-2,2,6], eave, front);
  if (!chief) {
    // An eclipsed sun behind the floating dragon crystal.
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      k.cube(brass, 2 * Math.sin(a), 2.72 + 2 * Math.cos(a), -4.03, 0.09, i % 2 ? 0.48 : 0.96, 0.11, [0,0,-a]);
    }
    k.emit(k.ring, brass, 0, 2.72, -4, 1.61, 1.61, 1.61);
    for (const x of [-5.4,-4.2,-3,3,4.2,5.4]) {
      k.cube(vermilion, x, 2.85, -4.13, 1.08, 4.2, 0.12);
      k.emit(k.gem, brass, x, 2.85, -4, 0.27, 0.68, 0.1);
    }
  }
  k.finish();
}
