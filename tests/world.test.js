import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTerrain } from '../src/terrain.js';
import { buildPilgrimRoad, floorHeight } from '../src/pilgrimRoad.js';
import { sanctuary, stone, ink, brass } from '../src/architecture.js';
import { carveGuardian } from '../src/creatures.js';

const scene = new THREE.Scene();
const forest = { x: 84, z: -150, clearing: 14, rx: 40, rz: 28 };
function segment(x,z,ax,az,bx,bz) {
  const t = THREE.MathUtils.clamp(((x-ax)*(bx-ax)+(z-az)*(bz-az)) / ((bx-ax)**2+(bz-az)**2), 0, 1);
  return Math.hypot(x-ax-t*(bx-ax), z-az-t*(bz-az));
}
const terrain = createTerrain(scene, forest, [[6,-135],[40,-135],[56,-141],[72,-148]], segment);
const boxes = [];
const update = buildPilgrimRoad(scene, terrain, (...b) => boxes.push(b));
const blocked = (x,z) => boxes.some(([a,b,c,d]) => Math.hypot(
  x - THREE.MathUtils.clamp(x,a,b), z - THREE.MathUtils.clamp(z,c,d)) < 0.5);

test('the crossing is continuous and both riverbanks funnel onto the deck', () => {
  let height = floorHeight(0,52,terrain);
  for (let z = 52; z >= 0; z -= 0.25) {
    const next = floorHeight(0,z,terrain);
    assert.ok(Math.abs(height-next) < 0.16, 'step at z=' + z);
    assert.ok(!blocked(0,z));
    height = next;
  }
  assert.ok(terrain.heightAt(0,30) < -2);
  assert.ok(floorHeight(0,30,terrain) > 1);
  for (const x of [-10,-3,3,10]) assert.ok(blocked(x,30));
});

test('new props leave the dojo route, clue sites and stair accessible', () => {
  for (let x = 3; x < 41; x++) assert.ok(!blocked(x,-37));
  for (const [x,z] of [[12,-152],[-19,-152],[19,-166],[-19,-161]]) assert.ok(!blocked(x,z));
  for (let z = -140; z > -155; z--) assert.ok(!blocked(0,z));
});

test('combat can still deform dirt without deforming the bridge', () => {
  const before = terrain.heightAt(0,-125);
  terrain.impact({x:0,z:-125});
  assert.ok(terrain.heightAt(0,-125) < before);
  const deck = floorHeight(0,30,terrain);
  terrain.impact({x:0,z:30});
  assert.equal(floorHeight(0,30,terrain),deck);
});

test('guardian copies share geometry without retaining the boss rig', () => {
  const carving = carveGuardian(stone, ink, brass);
  const copy = carving.clone();
  assert.equal(copy.children.length, 4);
  for (const [i, mesh] of copy.children.entries()) {
    assert.ok(mesh.isMesh && !mesh.isSkinnedMesh && !mesh.morphTargetInfluences);
    assert.equal(mesh.geometry, carving.children[i].geometry);
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  }
});

test('both roof variants and moving water have finite geometry and transforms', () => {
  update(12);
  for (const chief of [false,true]) {
    const hall = new THREE.Group();
    sanctuary(hall,chief);
    scene.add(hall);
  }
  scene.updateMatrixWorld(true);
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    assert.ok(mesh.matrixWorld.elements.every(Number.isFinite));
    if (mesh.isInstancedMesh) assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    for (const attr of Object.values(mesh.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
  });
});
