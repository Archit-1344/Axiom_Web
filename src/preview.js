import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animateFace, buildVillager, castReady, chiefDef, guideDef, healerDef, trainerDef } from './characters.js';
import { animateImp, buildDragon, buildImp } from './creatures.js';
import { poseActor } from './rig.js';

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
const studio = new RoomEnvironment();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(studio).texture;
scene.environmentIntensity = 0.48;
studio.dispose();
pmrem.dispose();
const camera = new THREE.PerspectiveCamera(33, 1, 0.02, 140);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 0.45;
controls.maxDistance = 85;
function lamp(color, intensity, x, y, z) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.set(x, y, z);
  scene.add(light);
}
lamp(0xffdfbe, 2.35, -4, 5, 4);
lamp(0xc4e0ff, 1.12, 3, 1, 1);
lamp(0xffc076, 3.4, 2, 4, -4);

await castReady;
const dragon = buildDragon();
const imp = buildImp();
const cast = new Map([
  ['Guide', buildVillager(guideDef).group],
  ['Healer', buildVillager(healerDef).group],
  ['Master', buildVillager(trainerDef).group],
  ['Ryujin', buildVillager(chiefDef).group],
  ['Guard', buildVillager({ name: 'GATE GUARD', robe: 0x2f3a46, accent: 0x8a2f2f, prop: 'spear' }).group],
  ['Forest imp', imp], ['Ryu', dragon.group]
]);
const closeup = document.querySelector('#closeup');
const expression = document.querySelector('#expression');
const walk = document.querySelector('#walk');
let model, zoom = false, speaking = false, walking = false;
function frame() {
  const isDragon = model === dragon.group;
  const height = model === imp ? 2.42 : model.scale.y * (model.name === 'GATE GUARD' ? 3.62 : 2.98);
  const focus = isDragon ? new THREE.Vector3(0, zoom ? 0 : 2.3, zoom ? 1 : -3)
    : new THREE.Vector3(0, zoom ? (model === imp ? 1.76 : 2.46 * model.scale.y) : height * 0.5, 0);
  const distance = isDragon ? (zoom ? 15 : 31) : (zoom ? 1.36 * model.scale.y : 2.12 * height);
  const width = isDragon ? (zoom ? 11 : 22) : zoom ? 0.85 : 1.55;
  const view = Math.max(distance, width * 1.85 / camera.aspect) * (innerWidth < 900 ? 1.21 : 1);
  controls.target.copy(focus);
  camera.position.copy(focus).addScaledVector(new THREE.Vector3(isDragon ? 0.54 : 0.18, 0.085, 1).normalize(), view);
  closeup.setAttribute('aria-pressed', String(zoom));
  controls.update();
}
function select(name) {
  if (model) scene.remove(model);
  model = cast.get(name);
  scene.add(model);
  walk.textContent = model === dragon.group ? 'Flight' : 'Walk';
  document.querySelector('h1').textContent = name;
  for (const button of document.querySelectorAll('nav:first-child button')) {
    button.setAttribute('aria-pressed', String(button.textContent === name));
  }
  frame();
}
for (const name of cast.keys()) {
  const button = document.createElement('button');
  button.textContent = name;
  button.onclick = () => select(name);
  document.querySelector('nav').append(button);
}
closeup.onclick = () => { zoom = !zoom; frame(); };
walk.onclick = () => {
  walking = !walking;
  walk.setAttribute('aria-pressed', String(walking));
};
expression.onclick = () => {
  speaking = !speaking;
  expression.setAttribute('aria-pressed', String(speaking));
};
document.querySelector('#reset').onclick = () => {
  zoom = speaking = walking = false;
  walk.setAttribute('aria-pressed', 'false');
  expression.setAttribute('aria-pressed', 'false');
  frame();
};
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (model) frame();
}
window.addEventListener('resize', resize);
resize();
select('Guide');
let previous = 0, flight = 0;
renderer.setAnimationLoop(ms => {
  const t = ms / 1000;
  const delta = Math.min(t - previous, 0.05);
  previous = t;
  if (model !== dragon.group) poseActor(model, t, delta, walking ? 1.58 * delta : 0);
  if (model === dragon.group) {
    flight += delta * (walking ? 2.5 : 0.56);
    dragon.head.position.y = 0.14 * Math.sin(flight);
    dragon.head.rotation.y = 0.105 * Math.sin(flight);
    dragon.segs.forEach((seg, i) => {
      const u = 1 - i / (dragon.segs.length - 1);
      seg.position.set(Math.sin(u * 7 + flight) * u * 5, 6 * Math.sin(u * Math.PI), -12 * u);
    });
    dragon.update(t, speaking ? 0.72 + 0.25 * Math.sin(5 * t) : 0, 0);
  } else if (model === imp) {
    animateImp(imp, t, speaking ? Math.abs(Math.sin(4 * t)) : 0);
  } else {
    animateFace(model, t, speaking);
  }
  controls.update();
  renderer.render(scene, camera);
});
