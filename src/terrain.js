import * as THREE from 'three';
import { createSoilMaps } from './surfaces.js';
import { approachHeight } from './pilgrimRoad.js';

const size = 360;
const west = -180, north = -240;
const stride = size + 1;
const smooth = THREE.MathUtils.smoothstep;

export function mountainGeometry(width, height, color) {
  const geometry = new THREE.ConeGeometry(width, height, 26, 14);
  const { position } = geometry.attributes;
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  const rock = new THREE.Color(color), snow = new THREE.Color(0xdbe9ee);
  const tint = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const t = position.getY(i) / height + 0.5;
    const angle = Math.atan2(z, x);
    const ridge = 0.26 * Math.sin(7 * angle + t * 2) + 0.17 * Math.cos(angle * 11 + t * 6);
    const radius = 1 + smooth(t, 0.04, 0.28) * (ridge + 0.45 * t);
    position.setX(i, x * radius + width * t * t * 0.27);
    position.setZ(i, z * radius);
    tint.copy(rock).lerp(snow, smooth(t + ridge * 0.32, 0.67, 0.83));
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  geometry.setAttribute('color', colors);
  geometry.computeVertexNormals();
  return geometry;
}

export function createTerrain(scene, forest, trail, distanceToSegment) {
  const geometry = new THREE.PlaneGeometry(size, size, size, size);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, north + size / 2);
  const { position, uv } = geometry.attributes;
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  geometry.setAttribute('color', colors);
  const meadow = new THREE.Color(0x849555);
  const moss = new THREE.Color(0x455f40);
  const dust = new THREE.Color(0xc09c73);
  const earth = new THREE.Color(0x806343);
  const color = new THREE.Color();
  const soil = new THREE.Color();
  const road = new Float32Array(position.count);

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const ax = Math.abs(x);
    const patch = Math.sin(x * 0.43 + z * 0.21) * Math.cos(0.39 * z) + 0.5 * Math.sin(z + 1.7 * x);
    const forestEdge = Math.hypot((x - forest.x) / forest.rx, (z - forest.z) / forest.rz);
    const clearing = Math.hypot(x - forest.x, z - forest.z) - forest.clearing - 1;
    let edge = Math.min(
      Math.max(ax - 22, Math.abs(z + 70) - 5),
      Math.max(ax - 6, Math.abs(z + 80) - 100),
      Math.max(Math.abs(x-14)-7,Math.abs(z-3)-6),
      distanceToSegment(x, z, 0, 14, 0, 55) - 3.7,
      distanceToSegment(x, z, 7, -37, 41, -37) - 1.9,
      Math.max(ax - 21, Math.abs(z + 30) - 19),
      distanceToSegment(x, z, -20, -115, -6, -115) - 2, clearing
    );
    if (z < -125 && x > 0) {
      for (let j = 1; j < trail.length; j++) {
        edge = Math.min(edge, distanceToSegment(x, z, ...trail[j - 1], ...trail[j]) - 2.5);
      }
    }
    road[i] = 1 - smooth(edge + patch * 0.65, -1.1, 1.1);
    const tracks = 1 - smooth(Math.abs(ax - 2.1 + 0.23 * Math.sin(z * 0.18)), 0, 0.95);
    const rut = tracks * smooth(z, -140, -133) * (1 - smooth(z, 14, 20))
      * smooth(Math.abs(z + 30), 18, 23);
    const fringe = smooth(Math.max(ax - 67, z - 17, -z - 180), 0, 32);
    const hills = 3.2 + 1.8 * Math.sin(0.13 * x) * Math.cos(0.15 * z) + 0.45 * patch;
    const relief = smooth(edge, 2, 9) * (1 - smooth(forestEdge, 1, 1.45));
    const elevation = hills * fringe * smooth(forestEdge, 1.05, 1.6)
      + relief * (0.68 + 0.48 * Math.sin(x * 0.4 + z * 0.2) + patch * 0.13) - rut * 0.055;
    position.setY(i, z > 14 ? approachHeight(x, z, hills) : elevation);
    uv.setXY(i, x / 5, -z / 5);
    soil.copy(dust).lerp(earth, Math.max(0.5 * rut, 1 - smooth(clearing, -3, 3)));
    color.copy(meadow).lerp(moss, 1 - smooth(forestEdge, 0.85, 1.25))
      .lerp(soil, road[i]).multiplyScalar(1 + 0.13 * patch + 0.09 * Math.sin(0.87 * x - z));
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  geometry.computeVertexNormals();
  const maps = createSoilMaps();
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    ...maps, vertexColors: true, roughness: 1
  }));
  ground.receiveShadow = true;
  scene.add(ground);

  // Use the same triangle diagonal as PlaneGeometry, including after a bolt impact.
  function heightAt(x, z) {
    const u = x - west, v = z - north;
    if (u < 0 || v < 0 || u >= size || v >= size) return 0;
    const a = Math.floor(u), b = Math.floor(v);
    const i = a + b * stride;
    const dx = u - a, dz = v - b;
    if (dx + dz <= 1) {
      return position.getY(i) * (1 - dx - dz) + position.getY(i + 1) * dx + position.getY(i + stride) * dz;
    }
    return position.getY(i + stride + 1) * (dx + dz - 1)
      + position.getY(i + 1) * (1 - dz) + position.getY(i + stride) * (1 - dx);
  }

  const depths = new Float32Array(position.count);
  const { normal } = geometry.attributes;
  const center = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const sum = new THREE.Vector3();
  // The six neighbours of an interior vertex in PlaneGeometry, in winding order.
  const ring = [1, 1 - stride, -stride, -1, stride - 1, stride, 1];
  function updateNormal(i) {
    center.fromBufferAttribute(position, i);
    sum.set(0, 0, 0);
    for (let j = 0; j < 6; j++) {
      a.fromBufferAttribute(position, i + ring[j]).sub(center);
      b.fromBufferAttribute(position, i + ring[j + 1]).sub(center);
      sum.add(a.cross(b));
    }
    sum.normalize();
    normal.setXYZ(i, sum.x, sum.y, sum.z);
  }

  function impact({ x, z }) {
    // Limit craters to the dirt in the two combat areas.
    const field = Math.abs(x) < 12 && z < -118 && z > -137;
    if (!field && Math.hypot(x - forest.x, z - forest.z) > forest.clearing - 2) return;
    const cx = Math.round(x), cz = Math.round(z);
    const origin = (cz - north) * stride + cx - west;
    let changed = false;
    for (let row = -2; row <= 2; row++) {
      for (let col = -2; col <= 2; col++) {
        const i = origin + row * stride + col;
        const depth = 0.24 * (1 - smooth(Math.hypot(cx + col - x, cz + row - z), 0, 2.2));
        if (depth <= depths[i]) continue;
        const darken = (1 - 2 * depth) / (1 - 2 * depths[i]);
        color.fromBufferAttribute(colors, i).multiplyScalar(darken);
        colors.setXYZ(i, color.r, color.g, color.b);
        position.setY(i, position.getY(i) + depths[i] - depth);
        depths[i] = depth;
        changed = true;
      }
    }
    if (!changed) return;
    for (let row = -3; row <= 3; row++) {
      const start = origin + row * stride - 3;
      for (let i = start; i < start + 7; i++) updateNormal(i);
      for (const attribute of [normal, colors, position]) attribute.addUpdateRange(start * 3, 7 * 3);
    }
    normal.needsUpdate = colors.needsUpdate = position.needsUpdate = true;
  }

  function isRoad(x, z) {
    return road[(Math.round(z) - north) * stride + Math.round(x) - west] > 0.25;
  }
  return { heightAt, impact, isRoad, maps };
}
