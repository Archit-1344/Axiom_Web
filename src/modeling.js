import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.castShadow = part.receiveShadow = true;
  parent.add(part);
  return part;
}

export function oval(parent, material, x, y, z, width, height, depth) {
  const part = mesh(parent, new THREE.SphereGeometry(1, 20, 14), material, x, y, z);
  part.scale.set(width, height, depth);
  return part;
}

// Each ring is [height, width radius, depth radius, offset X, offset Z].
// Soft folds follow the grain of the garment from seam to hem.
export function loft(rings, folds = 0, segments = 40) {
  const geometry = new THREE.PlaneGeometry(1, 1, segments, rings.length - 1);
  const { position, uv } = geometry.attributes;
  rings.forEach(([y, w, d, x = 0, z = 0], j) => {
    const v = j / (rings.length - 1);
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments - 0.5) * 2 * Math.PI;
      const wave = Math.cos(a * 14 + v * 1.2) + 0.45 * Math.cos(a * 23 - v);
      const radius = 1 + folds * wave * (1 - 0.55 * v);
      const k = j * (segments + 1) + i;
      position.setXYZ(k, x + w * radius * Math.sin(a), y, z + d * radius * Math.cos(a));
      uv.setXY(k, i / segments, v);
    }
  });
  // PlaneGeometry starts at the top, while our profiles start at the bottom.
  const indices = geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    [indices[i], indices[i + 1]] = [indices[i + 1], indices[i]];
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Vary cross section along a Catmull-Rom spine for fingers, horns and trim.
export function sweep(parent, material, knots, radii, sides = 10, steps = 16) {
  const path = new THREE.CatmullRomCurve3(knots.map(p => new THREE.Vector3(...p)));
  const geometry = new THREE.TubeGeometry(path, steps, 1, sides, false);
  const { position, normal } = geometry.attributes;
  const p = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    path.getPointAt(i / steps, p);
    const t = i / steps * (radii.length - 1);
    const j = Math.min(Math.floor(t), radii.length - 2);
    const r = THREE.MathUtils.lerp(radii[j], radii[j + 1], t - j);
    for (let k = 0; k <= sides; k++) {
      const index = i * (sides + 1) + k;
      position.setXYZ(index, p.x + r * normal.getX(index), p.y + r * normal.getY(index), p.z + r * normal.getZ(index));
    }
  }
  geometry.computeVertexNormals();
  return mesh(parent, geometry, material);
}

// Combine rigid parts once per animated pivot. Morph targets stay independent.
export function batchParts(group) {
  const sets = new Map();
  for (const part of group.children) {
    if (!part.isMesh || part.morphTargetInfluences) continue;
    if (!sets.has(part.material)) sets.set(part.material, []);
    sets.get(part.material).push(part);
  }
  for (const [material, parts] of sets) {
    if (parts.length < 2) continue;
    const geometries = parts.map(part => {
      part.updateMatrix();
      group.remove(part);
      return part.geometry.applyMatrix4(part.matrix);
    });
    mesh(group, mergeGeometries(geometries), material);
    geometries.forEach(g => g.dispose());
  }
}

function tile(data, size, srgb = false) {
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Derive a tangent-space normal and roughness from the same repeating relief.
function relief(pattern, size, repeats, strength) {
  const height = new Float32Array(size * size);
  const color = new Uint8Array(height.length * 4);
  const normal = new Uint8Array(color.length);
  const rough = new Uint8Array(color.length);
  for (let i = 0; i < height.length; i++) {
    const x = i % size, y = Math.floor(i / size);
    const h = pattern(x, y);
    height[i] = h;
    const shade = 148 + h * 105;
    color.set([shade, shade, shade, 255], i * 4);
    rough.set([255, 255 - h * 80, 255, 255], i * 4);
  }
  const at = (x, y) => height[((y + size) % size) * size + (x + size) % size];
  const n = new THREE.Vector3();
  for (let i = 0; i < height.length; i++) {
    const x = i % size, y = Math.floor(i / size);
    n.set(at(x - 1, y) - at(x + 1, y), at(x, y - 1) - at(x, y + 1), strength).normalize();
    normal.set([128 + 127 * n.x, 128 + 127 * n.y, 128 + 127 * n.z, 255], i * 4);
  }
  const maps = { map: tile(color, size, true), normalMap: tile(normal, size), roughnessMap: tile(rough, size) };
  for (const map of Object.values(maps)) map.repeat.set(...repeats);
  return maps;
}

export const silk = relief((x, y) => {
  const weave = Math.sin(Math.PI * x / 2) * Math.cos(Math.PI * y / 2);
  const brocade = Math.cos(Math.PI * (x + y) / 16) * Math.cos(Math.PI * (x - y) / 16);
  return 0.65 + 0.14 * weave + 0.18 * brocade;
}, 128, [5, 3], 1.7);

export const pores = relief((x, y) => {
  const noise = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return 0.26 + 0.65 * (noise - Math.floor(noise));
}, 256, [3, 7], 1.36);

export const scales = relief((x, y) => {
  const row = Math.floor(y / 32);
  const dx = ((x + 32 * row) % 64 - 32) / 32;
  const dy = y % 32 / 32;
  const arc = dy + dx * dx * 0.64;
  const ridge = arc > 1 ? dy + (1 - Math.abs(dx)) ** 2 * 0.64 - 1 : arc;
  return 0.14 + 0.76 * THREE.MathUtils.smoothstep(ridge, -0.2, 1) + 0.06 * Math.cos(Math.PI * x / 4);
}, 512, [2, 1], 0.36);

export const gold = new THREE.MeshStandardMaterial({ color: 0xe2ad57, metalness: 0.67, roughness: 0.32 });
export const leather = new THREE.MeshStandardMaterial({ color: 0x39241e, roughness: 0.61, normalMap: silk.normalMap });
export const steel = new THREE.MeshStandardMaterial({ color: 0x465163, metalness: 0.62, roughness: 0.34 });
