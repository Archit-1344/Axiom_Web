import * as THREE from 'three';
import { buildVillager, animateFace } from './characters.js';
import { poseActor } from './rig.js';
import { kit, point, cedar, stone, ink, brass, slate, vermilion, stoneMaps } from './architecture.js';

// Keep the cloister beyond the mountain camera's far plane. Both share the
// character controller, daylight, shadow map and depth postprocessing.
const origin = 650;
const glow = (color, intensity = 1.2) => new THREE.MeshStandardMaterial({
  color, emissive: color, emissiveIntensity: intensity, roughness: 0.24
});
const glass = [glow(0x17a4bb), glow(0xf39037), glow(0x9456bc)];
const plaster = new THREE.MeshStandardMaterial({ ...stoneMaps, color: 0xf1dfbd });
const runner = new THREE.MeshStandardMaterial({ color: 0x812436, roughness: 0.96 });

function cloister(k, block) {
  k.cube(stone, 0, -0.25, -16, 32, 0.44, 58);
  for (let x = -7; x <= 7; x++) {
    for (let j = 0; j < 34; j++) {
      k.cube(stone, x * 1.44, -0.08, 7 - j * 1.44, 1.424, 0.16, 1.425, 0,
        (j * 7 + x * x) % 5 ? 0xdbccc0 : 0xada899);
    }
  }
  k.cube(plaster, 0, 4.5, 9, 32, 9, 1);
  for (const s of [-1,1]) {
    // Two dormitory wings with open galleries and tiled sloping roofs.
    k.cube(plaster, s * 12, 4.55, -5, 4, 9.1, 28);
    k.cube(slate, s * 11.5, 9.65, -5, 6.8, 0.35, 29, [0,0,s * 0.31]);
    k.cube(slate, s * 8.22, 4.96, -5, 4.25, 0.25, 28, [0,0,s * 0.31]);
    k.cube(cedar, s * 6.5, 4.09, -5, 0.44, 0.42, 28);
    for (let j = 0; j < 7; j++) {
      const z = 7 - j * 4;
      k.pole(stone, s * 6.5, 2.04, z, 0.28, 4.08);
      block(s * 6.5, z, 0.7, 0.7);
      for (const y of [0.28,3.73]) k.pole(ink, s * 6.5, y, z, 0.44, 0.46);
      for (const y of [2.3,7.12]) {
        k.cube(ink, s * 9.95, y, z, 0.25, 2.2, 2);
        k.cube(glass[1], s * 9.79, y, z, 0.08, 1.94, 1.74);
        k.cube(cedar, s * 9.71, y, z, 0.1, 1.98, 0.1);
        k.cube(cedar, s * 9.71, y, z, 0.1, 0.1, 1.79);
      }
      if (j % 2) k.lantern(s * 6.5, 3.5, z - 2, 0.86);
    }
    // Kitchen garden, benches, breakfast bowls and laundry.
    for (const z of [-2,-11]) {
      const x = s * 4.9;
      k.cube(cedar, x, 0.42, z, 1.22, 0.84, 3.78);
      block(x,z,1.22,3.78);
      for (let i = 0; i < 19; i++) {
        const px = x + 0.32 * Math.sin(i * 11), pz = z + (i - 9) * 0.18;
        k.emit(k.boulder, stone, px, 0.93, pz, 0.48, 0.44, 0.39, i, 0x539452);
        k.emit(k.ball, i % 2 ? vermilion : brass, px, 1.31, pz, 0.12, 0.12, 0.12);
      }
    }
    k.cube(cedar, s * 4.7, 0.95, -6.4, 1.42, 0.15, 3.5);
    block(s * 4.7,-6.4,1.48,3.5);
    for (const dz of [-1,1]) {
      k.cube(cedar, s * 4.7, 0.49, -6.4 + dz, 1.09, 0.98, 0.21);
      k.pole(plaster, s * 4.7, 1.12, -6.4 + dz, 0.3, 0.19);
      k.emit(k.ball, brass, s * 4.7, 1.23, -6.4 + dz, 0.22, 0.11, 0.14);
    }
    k.beam(cedar, point(s * 6.5,3.3,-5), point(s * 6.5,3.3,-9), 0.028);
    for (let j = 0; j < 4; j++) k.cube(j % 2 ? plaster : runner, s * 6.5, 2.6, -5.6 - j, 0.06, 1.42, 0.79);
  }
}

function church(k, block) {
  // A tall open nave. The three colours in the rose window repeat at the altar.
  k.cube(ink, 0, 15.2, -30, 22, 0.52, 24);
  k.cube(stone, 0, 7.5, -41, 22, 15, 1);
  k.cube(runner, 0, 0.017, -28, 4.4, 0.03, 23);
  for (const s of [-1,1]) {
    k.cube(brass, s * 2.03, 0.038, -28, 0.065, 0.015, 23);
    k.cube(stone, s * 10.5, 7.5, -30, 1, 15, 23);
    k.cube(stone, s * 7.35, 7.5, -19, 7.7, 15, 1.3);
    block(s * 7.35,-19,7.7,1.3);
    k.cube(stone, s * 8.1, 10, -19, 5.7, 20, 4.9);
    k.emit(k.tip, slate, s * 8.1, 24, -19, 4.12, 8, 4.12);
    k.pole(brass, s * 8.1, 28, -19, 0.11, 2.2);
    k.cube(runner, s * 5.25, 6.3, -16.45, 2, 8.6, 0.12);
    k.emit(k.ring, brass, s * 5.25, 6.3, -16.3, 0.76, 0.76, 0.76);
    k.emit(k.gem, brass, s * 5.25, 6.3, -16.26, 0.36, 0.62, 0.17);
    for (let i = 0; i < 5; i++) {
      const z = -18.15 - i * 5.4;
      const radius = i ? 8.55 : 3.78;
      k.pole(stone, s * radius, 4.16, z, 0.43, 8.32);
      block(s * radius,z,0.93,0.93);
      for (const y of [0.54,7.62,8.14]) k.pole(brass, s * radius, y, z, 0.56, 0.24);
      let last = point(s * radius, 8.2, z);
      for (let j = 1; j <= 12; j++) {
        const angle = j * Math.PI / 24;
        const next = point(s * radius * Math.cos(angle), 8.2 + 5.8 * Math.sin(angle), z);
        k.beam(stone, last, next, 0.44);
        k.beam(brass, last.clone().add(point(0,0,0.42)), next.clone().add(point(0,0,0.42)), 0.079);
        last = next;
      }
      if (i < 4) {
        for (let j = -1; j <= 1; j++) {
          k.cube(glass[j+1], s * 9.9, 6, z - 2.7 + j, 0.22, 8 - Math.abs(j), 0.88);
        }
      }
      if (i > 0 && i < 4) {
        k.cube(cedar, s * 5.45, 0.57, z, 5.1, 0.16, 1.1);
        k.cube(cedar, s * 5.45, 0.73, z + 0.47, 5.1, 1.46, 0.17);
        block(s * 5.45,z,5.1,1.1);
      }
    }
  }
  k.cube(stone, 0, 12, -19, 7.1, 6, 1.17);
  for (const [z,y,r] of [[-18.3,11.23,1.75],[-40.3,8.4,4.58]]) {
    k.emit(k.ring, brass, 0, y, z, r, r, r);
    k.emit(k.ring, brass, 0, y, z, r * 0.5, r * 0.5, r * 0.5);
    k.emit(k.gem, glass[1], 0, y, z, r * 0.26, r * 0.43, 0.24);
    for (let j = 0; j < 18; j++) {
      const a = j * Math.PI / 9;
      k.emit(k.gem, glass[j % 3], Math.sin(a) * r * 0.73, y + Math.cos(a) * r * 0.73,
        z, r * 0.12, r * 0.25, 0.18, [0,0,-a]);
    }
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 3.7;
    k.pole(ink, x, 0.72, -38, 0.76, 1.44);
    k.pole(brass, x, 0.16, -38, 0.83, 0.28);
    k.pole(brass, x, 1.42, -38, 0.87, 0.16);
    k.emit(k.ring, brass, x, 2.8, -38, 1.14, 1.14, 1.14);
    block(x,-38,1.6,1.6);
  }
}

export function createPrologue(scene) {
  const root = new THREE.Group();
  root.name = 'AXIOM Orphanage and Church';
  root.position.z = origin;
  scene.add(root);
  const k = kit(root), colliders = [];
  function block(x,z,w,d) {
    colliders.push({ minX: x - w/2, maxX: x + w/2, minZ: origin + z - d/2, maxZ: origin + z + d/2 });
  }
  cloister(k, block);
  church(k, block);
  k.finish();
  const seals = glass.map((mat,i) => {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.51), mat.clone());
    mesh.position.set((i - 1) * 3.7, 2.8, -38);
    mesh.scale.y = 1.51;
    root.add(mesh);
    return mesh;
  });
  const actors = [];
  function actor(def, x, z) {
    const { group } = buildVillager(def);
    group.position.set(x,0,z);
    actors.push(group);
    root.add(group);
    return group;
  }
  const max = actor({ name: 'MAX', robe: 0x31577b, accent: 0xd59c4f, scale: 0.88, facing: 0.45 }, -2.22,-6);
  const sister = actor({ name: 'SISTER', robe: 0xf4ecd5, accent: 0x263453, facing: -0.18 }, 1,-15);
  actor({ name: 'SISTER', robe: 0xd1c9b9, accent: 0x384253, facing: -1.18, prop: 'basket' }, 3.4,-3);
  actor({ name: 'CHILD', robe: 0x8c493a, accent: 0xd1ad86, scale: 0.68, facing: 1.9 }, -3.36,-9);
  block(-8.1,-19,5.7,4.9);
  block(8.1,-19,5.7,4.9);
  const steps = [
    { name: 'MAX', task: 'Find Max by the breakfast tables.', target: max,
      lines: ['You saved me the last bun. I thought the Sisters would catch you.',
        'We’ve shared a room here since we were little. Think we can talk the Church into sending us to the same village?',
        'Sister is waiting under the arch. Come on.'] },
    { name: 'SISTER', task: 'Meet Sister at the church doors.', target: sister,
      lines: ['I used to count your muddy footprints all the way down this aisle. Today you walk it for the last time.',
        'Three villages have sent their seals to AXIOM. Stand before them. One will answer for each of you.'] },
    { name: 'THE SELECTION', task: 'Walk down the aisle to the three seals.', x: 0, z: -35,
      lines: ['The second seal burns amber. Max steps forward.',
        '“Max, the second village has chosen you. You will train there to defend its people against monsters.”',
        'The first seal shines blue. Its light pools at your feet.',
        '“Shenlong Peak has chosen you. Go to Ryujin, the Dragon Emperor.”'] },
    { name: 'MAX', task: 'Say goodbye to Max beside the seals.', target: max,
      lines: ['Different roads, then. Here. Half a bun for the climb.',
        'Write to me when you reach the peak. I want to know what a dragon looks like.'] }
  ];
  let stage = 0;
  function nearby(p) {
    const step = steps[stage];
    const t = step.target?.position ?? step;
    return Math.hypot(p.x - t.x, p.z - origin - t.z) < 3.9;
  }
  function advance() {
    stage++;
    if (stage === 2) {
      max.position.set(-1.85,0,-35);
      max.rotation.y = 0.56;
    }
    return steps[stage];
  }
  function update(p, dt, time, speaking, line) {
    p.x = THREE.MathUtils.clamp(p.x, -9.35, 9.35);
    p.z = THREE.MathUtils.clamp(p.z, origin - 39.92, origin + 6);
    for (const [i, actor] of actors.entries()) {
      const dx = p.x - actor.position.x, dz = p.z - origin - actor.position.z;
      const dist = Math.hypot(dx,dz);
      if (dist < 0.95) {
        const a = Math.atan2(dx,dz);
        p.x = actor.position.x + Math.sin(a) * 0.95;
        p.z = origin + actor.position.z + Math.cos(a) * 0.95;
      }
      poseActor(actor, time + i, dt);
      animateFace(actor, time, speaking && actor === steps[stage].target);
    }
    for (const [i, mesh] of seals.entries()) {
      mesh.rotation.y = time + i;
      mesh.position.y = 2.8 + Math.sin(time * 1.8 + i) * 0.13;
      const chosen = stage === 2 && speaking ? (line < 2 ? 1 : 0) : stage === 3 ? 0 : -1;
      mesh.material.emissiveIntensity = i === chosen ? 4 : 1.2;
    }
  }
  return { start: point(0,0,origin + 1.8), colliders, nearby, advance, update,
    remove: () => scene.remove(root), get step() { return steps[stage]; } };
}
