import * as THREE from 'three';
import { kit, point, cedar, vermilion, ink, brass, stone, stoneMaps } from './architecture.js';

const smooth = THREE.MathUtils.smoothstep;
export function approachHeight(x, z, hills) {
  const ax = Math.abs(x);
  const banks = smooth(Math.abs(z - 30), 3, 8);
  const road = 5.5 * smooth(z, 38, 57);
  const valley = road + hills * smooth(ax, 5, 16) * smooth(z, 14, 24);
  return THREE.MathUtils.lerp(-3.4, valley, banks);
}
const arch = z => 1.26 * (1 - ((z - 30) / 9) ** 2);

export function floorHeight(x, z, terrain) {
  if (Math.abs(x) < 3.38 && z >= 21 && z <= 39) return arch(z) + 0.045;
  if (Math.abs(x) < 8.5 && z < -159.5 && z > -172.5) return 0.2;
  if (Math.abs(x) < 28 && z < -140 && z > -176) return Math.abs(x) < 2.8 ? 0.11 : 0.065;
  if (Math.abs(z + 115) < 10 && x > -38 && x < -21) return 0.2;
  return terrain.heightAt(x,z);
}

function section(scene, name) {
  const root = new THREE.Group();
  root.name = name;
  scene.add(root);
  return kit(root);
}

function festoon(k, z, width, height, count) {
  let last;
  for (let i = 0; i <= count * 2; i++) {
    const t = i / count - 1;
    const p = point(width * t, height + 1.45 * t ** 2, z);
    if (last) k.beam(cedar, last, p, 0.035);
    if (i % 2) k.lantern(p.x, p.y - 0.4, z, 0.88);
    last = p;
  }
}

// A spiral of drooping branches with split fans at the tips. All cedars
// instance this one canopy and vary its angle, height, girth and tone.
function cedarCrown() {
  const vertices = [], colors = [];
  function triangle(a,b,c,shade) {
    for (const v of [a,b,c]) {
      vertices.push(v.x,v.y,v.z);
      colors.push(shade * 0.8, shade, shade * 0.91);
    }
  }
  for (let i = 0; i < 82; i++) {
    const t = i / 82, a = i * 2.4;
    const y = 0.29 + t * 0.76;
    const radius = (0.24 + 0.05 * Math.sin(42 * i)) * (1 - 0.87 * t);
    const vec = (r,h,w) => point(radius * (r * Math.cos(a) - w * Math.sin(a)),
      y + h * radius, radius * (r * Math.sin(a) + w * Math.cos(a)));
    const start = vec(0,0,0), spine = vec(0.55,-0.08,0);
    for (const sign of [-1,1]) {
      let edge = vec(0.25,-0.34,0.32 * sign);
      const tone = 0.49 + 0.39 * t + 0.11 * Math.sin(i * 23);
      triangle(start, spine, edge, tone);
      for (let j = 0; j < 4; j++) {
        const tip = vec(0.62 + 0.16 * j, -0.43 + 0.05 * Math.sin(i+j), sign * (0.46 - 0.14 * j));
        const next = vec(0.52 + 0.14 * j, -0.27, sign * (0.27 - 0.09 * j));
        triangle(spine, edge, tip, tone);
        triangle(spine, tip, next, tone + 0.16);
        edge = next;
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

function crossing(scene, terrain, solid) {
  const k = section(scene, 'Pilgrim crossing');
  const water = new THREE.MeshStandardMaterial({
    ...stoneMaps, color: 0x398787, roughness: 0.24, metalness: 0.14,
    normalScale: new THREE.Vector2(1.6, 0.6)
  });
  water.normalMap = stoneMaps.normalMap.clone();
  water.normalMap.repeat.set(25, 3);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(154, 18), water);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, -1.25, 30);
  river.receiveShadow = true;
  scene.add(river);
  for (let i = 0; i < 48; i++) {
    const z = 21 + (i + 0.5) * 0.375;
    const tilt = Math.atan(2.52 * (z - 30) / 81);
    k.cube(cedar, 0, arch(z) - 0.08, z, 6.82, 0.24, 0.383,
      [tilt,0,0], i % 3 === 0 ? 0xdcd4c9 : 0xffffff);
  }
  for (const s of [-1,1]) {
    const x = s * 3.18;
    solid(x - 0.16, x + 0.16, 21, 39);
    // The banks funnel travellers onto the bridge.
    solid(s < 0 ? -180 : 3.22, s < 0 ? -3.22 : 180, 23, 37);
    for (let i = 0; i <= 12; i++) {
      const z = 21 + i * 1.5;
      const y = arch(z);
      k.pole(vermilion, x, y + 0.51, z, 0.14, 1.58);
      k.pole(brass, x, y + 1.31, z, 0.18, 0.11);
      if (i % 3 === 0) {
        k.pole(ink, x, y - 2.1, z, 0.29, 4.2);
        k.lantern(x, y + 1.83, z, 0.87);
        k.pole(ink, x, y + 2.28, z, 0.4, 0.12);
      }
      if (!i) continue;
      for (const dy of [-0.34,0.45,1.1]) {
        k.beam(dy < 0 ? ink : vermilion, point(x, y + dy, z),
          point(x, arch(z - 1.5) + dy, z - 1.5), dy < 0 ? 0.29 : 0.098);
      }
    }
    for (let i = 0; i < 69; i++) {
      const x = 5.1 + i * 0.89;
      const z = 30 + s * (5 + Math.sin(i * 31));
      for (const bank of [-1,1]) {
        k.emit(k.boulder, stone, bank * x, -1.35, z, 0.84 + Math.sin(i) * 0.52,
          0.8 + Math.cos(i * 13) * 0.5, 0.81, i, 0x868f87);
      }
    }
  }
  k.finish();
  const pine = new THREE.MeshStandardMaterial({
    color: 0x477c5d, vertexColors: true, side: THREE.DoubleSide, flatShading: true
  });
  const canopy = cedarCrown();
  const grove = section(scene, 'South ridge cedars');
  for (let i = 1; i <= 112; i++) {
    const x = (i % 2 ? 1 : -1) * (6 + (i * 17.4 % 54));
    const z = i % 4 < 2 ? 40 + (i * 3.91 % 31) : 11 + (i * 9.7 % 10);
    if (Math.abs(x) < 17 && z < 16) continue;
    const y = terrain.heightAt(x,z), h = 6 + Math.sin(i * 42) * 2 + i % 5;
    grove.pole(cedar, x, y + h * 0.49, z, h * 0.021, h * 0.98);
    solid(x - 0.78, x + 0.78, z - 0.78, z + 0.78);
    const width = h * (1 + 0.13 * Math.sin(17 * i));
    grove.emit(canopy, pine, x, y, z, width, h, width, i, i % 2 ? 0xb4ceca : 0xffffff);
    grove.emit(grove.boulder, stone, x, y, z, 1.5, 1.3, 1.3, i, 0x777776);
  }
  grove.finish();
  return time => { water.normalMap.offset.x = time * 0.12; };
}

function paving(k, x, z, columns, rows, w, d, y) {
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      k.cube(stone, x + i * w, y - 0.07, z - j * d, w - 0.035, 0.14, d - 0.035,
        0, [0xcacac4, 0x909597, 0xa7a5a0, 0xb3b0a7][(i * i + j * 7 + i * j) % 4]);
    }
  }
}

export function buildPilgrimRoad(scene, terrain, solid) {
  const animateRiver = crossing(scene, terrain, solid);
  const square = section(scene, 'Lantern market');
  for (const z of [-4,-24,-44]) {
    for (const s of [-1,1]) square.pole(cedar, s * 7.5, 4.58, z, 0.084, 3.05);
    festoon(square, z, 7.5, 4.6, 9);
  }
  paving(square, 6.6, -35.85, 28, 3, 1.2, 1.12, 0.034);
  paving(square, -19.2, -114, 12, 3, 1.2, 1, 0.034);
  square.finish();

  const court = section(scene, 'Court of petitions');
  paving(court, -2.2, -140.5, 5, 19, 1.1, 1, 0.115);
  for (const s of [-1,1]) {
    // Petition tablets hang in the side courts, away from the three clue sites.
    const x = s * 14, z = -146;
    solid(x - 3.2, x + 3.2, z - 0.37, z + 0.37);
    for (const dx of [-2.96, 2.96]) {
      court.pole(vermilion, x + dx, 1.84, z, 0.18, 3.66);
      court.pole(stone, x + dx, 0.32, z, 0.35, 0.54);
    }
    court.cube(ink, x, 3.48, z, 7.05, 0.28, 1.31);
    court.cube(brass, x, 3.32, z, 7.14, 0.065, 1.34);
    for (let j = 0; j < 3; j++) {
      const y = 1.42 + j * 0.69;
      court.cube(cedar, x, y, z, 6, 0.12, 0.2);
      for (let i = -5; i <= 5; i++) {
        if ((i * 3 + j) % 7 === 0) continue;
        const px = x + 0.49 * i;
        court.pole(vermilion, px, y - 0.08, z - 0.1, 0.025, 0.26);
        court.cube(cedar, px, y - 0.33, z - 0.1, 0.4, 0.31, 0.075, [0,0,0.16 * Math.sin(i + j)]);
        court.emit(court.gem, brass, px, y - 0.33, z - 0.16, 0.068, 0.1, 0.018);
      }
    }
    for (const z of [-143,-149,-155]) {
      court.pole(vermilion, s * 3.45, 2.86, z, 0.22, 5.7);
      court.pole(ink, s * 3.45, 0.55, z, 0.29, 1.08);
      court.pole(brass, s * 3.45, 1.11, z, 0.3, 0.09);
      solid(s * 3.45 - 0.25, s * 3.45 + 0.25, z - 0.24, z + 0.24);
      if (s === 1) {
        court.cube(vermilion, 0, 4.7, z, 8.2, 0.29, 0.3);
        court.cube(ink, 0, 5.7, z, 9.05, 0.39, 0.66);
        court.cube(brass, 0, 5.49, z, 8.98, 0.07, 0.63);
        court.cube(vermilion, 0, 5.08, z, 0.5, 0.87, 0.32);
      }
    }
  }
  court.finish();
  return animateRiver;
}
