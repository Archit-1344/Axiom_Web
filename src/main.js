import {arts,basics,createMagic} from './magic.js';
import {witnessLines} from './witnesses.js';
import {doorway,shell,updateDoors,toggleDoor,indoorCamera} from './doors.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';
import { createDominoProtocol } from './domino.js';
import { createPrologue } from './prologue.js';
import { createTrainingGrounds } from './trainingGrounds.js';
import { createLighting } from './lighting.js';
import { createTerrain, mountainGeometry } from './terrain.js';
import { buildPilgrimRoad, floorHeight } from './pilgrimRoad.js';
import { lampMaps } from './surfaces.js';
import {createHero} from './hero.js';
import {createProgression,regions} from './progression.js';
import {createFolio} from './folio.js';
import {buildRegion} from './frontiers.js';
import { plantVillage } from './vegetation.js';
import { animateFace, buildVillager, castReady, chiefDef, guideDef, healerDef, trainerDef } from './characters.js';
import { animateImp, buildDragon, buildImp, carveGuardian } from './creatures.js';
import { poseActor } from './rig.js';
import { kit, roof, sanctuary, timberMaps, stoneMaps, cedar, brass, lamp, jade } from './architecture.js';

try {
  await castReady;
} catch (error) {
  document.getElementById('loading').textContent = 'Unable to load the character models. Reload to retry.';
  throw error;
}

// ============================
// AXIOM - SHENLONG PEAK
// ============================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb9c8);
scene.fog = new THREE.Fog(0x98b4c2, 32, 275);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  400
);

const renderer = new THREE.WebGLRenderer();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 0.95;

document.getElementById('game').appendChild(renderer.domElement);

// ============================
// INTRO / START SCREEN
// ============================

let gameStarted = false;

const introStyle = document.createElement('style');
introStyle.textContent = `
  #introScreen {
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at center, rgba(16, 22, 26, 0.88) 0%, rgba(7, 10, 12, 0.98) 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    color: #eee3d0;
    font-family: Inter, sans-serif;
    z-index: 300;
    padding: 24px;
    transition: opacity 0.9s ease;
  }

  #introSubtitle {
    color: #bba47e;
    font-size: 12px;
    letter-spacing: 5px;
    margin-bottom: 12px;
  }

  #introTitle {
    color: #e8c68b;
    font-family: Georgia, serif;
    font-size: clamp(36px, 5vw, 56px);
    letter-spacing: 8px;
    margin-bottom: 28px;
    text-shadow: 0 4px 20px rgba(0, 0, 0, 0.8);
  }

  #introStory {
    max-width: 620px;
    font-size: 15px;
    line-height: 1.85;
    color: #d9ccb4;
    margin-bottom: 34px;
  }

  #introControls {
    font-size: 12px;
    letter-spacing: 2px;
    color: #9e8a68;
    margin-bottom: 42px;
    line-height: 1.8;
  }

  #introPrompt {
    color: #f1dfbd;
    font-size: 14px;
    letter-spacing: 4px;
    padding: 12px 28px;
    border: 1px solid rgba(215, 183, 126, 0.6);
    background: rgba(215, 183, 126, 0.08);
    animation: pulsePrompt 2s infinite ease-in-out;
  }

  @keyframes pulsePrompt {
    0%, 100% { opacity: 0.55; }
    50% { opacity: 1; }
  }
`;
document.head.appendChild(introStyle);

const introScreen = document.createElement('div');
introScreen.id = 'introScreen';
introScreen.innerHTML = `
  <div id="introSubtitle">PART I</div>
  <div id="introTitle">AXIOM: SHENLONG PEAK</div>
  <div id="introStory">
    You and Max grew up in the care of the Sisters of AXIOM. Today, three villages
    send their seals to the church. Before the sun sets, each of you will know
    which road to take.<br><br>
    Walk the church aisles or follow the east road to Willowmere before saying goodbye.
    At the altar, choose your first village. Visit its dwarf smith for your first sword. Press K for character, skills and roads.
  </div>
  <div id="introControls">
    ARROWS — MOVE &nbsp;·&nbsp; SHIFT — WALK &nbsp;·&nbsp; WASD / RIGHT DRAG — CAMERA &nbsp;·&nbsp; E — INTERACT<br>
    M — MAP &nbsp;·&nbsp; J — JOURNAL &nbsp;·&nbsp; I — PACK &nbsp;·&nbsp; F — STRIKE &nbsp;·&nbsp; Q — GUARD &nbsp;·&nbsp; SPACE — DODGE
  </div>
  <div id="introPrompt">PRESS ENTER TO BEGIN</div>
  <div style="margin-top:20px;letter-spacing:2px;font-size:11px">P &nbsp;·&nbsp; START AT THE MOUNTAIN PASS</div>
`;
document.getElementById('game').appendChild(introScreen);

window.addEventListener('keydown', (event) => {
  if ((event.code === 'Enter' || event.code === 'KeyP') && !gameStarted) {
    if (event.code === 'KeyP') enterPass();
    gameStarted = true;
    introScreen.style.opacity = '0';
    setTimeout(() => {
      introScreen.style.display = 'none';
    }, 900);
  }
});

// ============================
// LIGHTING
// ============================

const lighting = createLighting(renderer, scene, camera);

// ============================
// TERRAIN
// ============================

const FOREST = { x: 84, z: -150, clearing: 14, rx: 40, rz: 28 };
const FOREST_PATH = [[6, -135], [40, -135], [56, -141], [72, -148]];
const terrain = createTerrain(scene, FOREST, FOREST_PATH, distToSeg);

// ============================
// COLLISION SYSTEM
// ============================

const worldColliders = [];    // mountains, healer house, fixed NPCs
const villageColliders = [];  // rebuilt together with the village
const PLAYER_RADIUS = 0.5;

function addBoxCollider(list, minX, maxX, minZ, maxZ) {
  list.push({ minX, maxX, minZ, maxZ });
}

function addCircleCollider(list, x, z, r) {
  list.push({ x, z, r });
}

// Pushes a position (THREE.Vector3) out of every collider it overlaps.
function resolveCollisions(position, radius, lists = [worldColliders, villageColliders]) {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;

    for (const list of lists) {
      for (const c of list) {
        if (c.r !== undefined) {
          const dx = position.x - c.x;
          const dz = position.z - c.z;
          const min = c.r + radius;
          const d2 = dx * dx + dz * dz;

          if (d2 < min * min) {
            const d = Math.sqrt(d2) || 0.0001;
            const push = min - d;
            position.x += (dx / d) * push;
            position.z += (dz / d) * push;
            moved = true;
          }
        } else {
          const nx = Math.max(c.minX, Math.min(position.x, c.maxX));
          const nz = Math.max(c.minZ, Math.min(position.z, c.maxZ));
          const dx = position.x - nx;
          const dz = position.z - nz;
          const d2 = dx * dx + dz * dz;

          if (d2 < radius * radius) {
            if (d2 > 1e-8) {
              const d = Math.sqrt(d2);
              const push = radius - d;
              position.x += (dx / d) * push;
              position.z += (dz / d) * push;
            } else {
              // Centre is inside the box: exit through the nearest face.
              const left = position.x - c.minX;
              const right = c.maxX - position.x;
              const back = position.z - c.minZ;
              const front = c.maxZ - position.z;
              const m = Math.min(left, right, back, front);

              if (m === left) position.x = c.minX - radius;
              else if (m === right) position.x = c.maxX + radius;
              else if (m === back) position.z = c.minZ - radius;
              else position.z = c.maxZ + radius;
            }
            moved = true;
          }
        }
      }
    }

    if (!moved) break;
  }
}

const _probe = new THREE.Vector3();

function isSpotFree(x, z, radius) {
  _probe.set(x, 0, z);
  resolveCollisions(_probe, radius);
  return Math.abs(_probe.x - x) < 0.001 && Math.abs(_probe.z - z) < 0.001;
}

// Returns the requested spot, or the nearest free spot around it.
function findFreeSpot(x, z, radius = 0.8) {
  if (isSpotFree(x, z, radius)) return { x, z };

  for (let ring = 1; ring <= 20; ring++) {
    const dist = ring * 1.2;

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const cx = x + Math.cos(angle) * dist;
      const cz = z + Math.sin(angle) * dist;

      if (isSpotFree(cx, cz, radius)) return { x: cx, z: cz };
    }
  }

  return { x, z };
}

// Builds a collider from a placed model's real bounds.
// kind: 'box' (default) | 'trunk' (small circle, ignores the canopy)
//       | 'gate' (two pillars, the opening stays walkable)
function registerModelCollider(model, kind = 'box') {
  model.updateMatrixWorld(true);

  const b = new THREE.Box3().setFromObject(model);
  if (b.isEmpty()) return;

  const size = b.getSize(new THREE.Vector3());
  const cx = (b.min.x + b.max.x) / 2;
  const cz = (b.min.z + b.max.z) / 2;

  if (kind === 'trunk') {
    addCircleCollider(
      villageColliders, cx, cz,
      Math.max(0.6, Math.min(size.x, size.z) * 0.1)
    );
  } else if (kind === 'gate') {
    if (size.x >= size.z) {
      const w = size.x * 0.14;
      addBoxCollider(villageColliders, b.min.x, b.min.x + w, b.min.z, b.max.z);
      addBoxCollider(villageColliders, b.max.x - w, b.max.x, b.min.z, b.max.z);
    } else {
      const w = size.z * 0.14;
      addBoxCollider(villageColliders, b.min.x, b.max.x, b.min.z, b.min.z + w);
      addBoxCollider(villageColliders, b.min.x, b.max.x, b.max.z - w, b.max.z);
    }
  } else {
    addBoxCollider(villageColliders, b.min.x, b.max.x, b.min.z, b.max.z);
  }
}

const COLLIDER_KINDS = { gate: 'gate', plumTree: 'trunk' };

// ============================
// MOUNTAIN SCENERY
// ============================

function createMountain(x, z, height, width, color) {
  const geometry = mountainGeometry(width, height, color);

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 1
  });

  const mountain = new THREE.Mesh(geometry, material);

  mountain.position.set(x, height / 2 - 2, z);
  mountain.rotation.y = x * 0.13;
  mountain.castShadow = true;
  mountain.receiveShadow = true;

  scene.add(mountain);

  // Solid footprint (radius of the cone where it meets the ground).
  addCircleCollider(worldColliders, x, z, width * (1 - 2 / height) - 1);
}


createMountain(-110, -55, 55, 27, 0x596b79);
createMountain(110, -60, 65, 30, 0x657987);
createMountain(-125, -100, 45, 24, 0x788b96);
createMountain(125, -105, 50, 25, 0x526575);

// Rear mountains moved back to leave an open clearing for the imps.
createMountain(0, -225, 85, 40, 0x43566a);
createMountain(-75, -215, 65, 32, 0x667c8b);
createMountain(75, -215, 75, 35, 0x536b7d);


// ============================
// VILLAGE GROUPS
// ============================

// Old procedural village: hidden after the new village loads.
const village = new THREE.Group();
village.name = 'OldPrimitiveVillage';
scene.add(village);

// New asset-based village.
const villageModelsGroup = new THREE.Group();
villageModelsGroup.name = 'ShenlongPeakModels';
scene.add(villageModelsGroup);

// ============================
// SHARED MATERIALS
// ============================

const woodMaterial = new THREE.MeshStandardMaterial({
  color: 0x60432f,
  roughness: 1
});

const darkWoodMaterial = new THREE.MeshStandardMaterial({
  color: 0x382b25,
  roughness: 1
});

const wallMaterial = new THREE.MeshStandardMaterial({
  color: 0x9b8a70,
  roughness: 1
});

const roofMaterial = new THREE.MeshStandardMaterial({
  color: 0x303b42,
  roughness: 1,
  flatShading: true
});

const stoneMaterial = new THREE.MeshStandardMaterial({
  color: 0x686c68,
  roughness: 1
});

const warmLightMaterial = new THREE.MeshStandardMaterial({
  ...lampMaps,
  color: 0xffb45c,
  emissive: 0xff8a24,
  emissiveIntensity: 4.5
});

// ============================
// OLD PROCEDURAL VILLAGE
// These functions are retained but
// their group will be hidden.
// ============================

function createHouse(x, z, scale = 1) {
  const house = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(6, 3.5, 5),
    wallMaterial
  );
  body.position.y = 1.75;
  house.add(body);

  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(6.3, 0.35, 5.3),
    darkWoodMaterial
  );
  foundation.position.y = 0.2;
  house.add(foundation);

  const leftRoof = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.3, 6),
    roofMaterial
  );
  leftRoof.position.set(-1.55, 3.85, 0);
  leftRoof.rotation.z = 0.48;
  house.add(leftRoof);

  const rightRoof = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.3, 6),
    roofMaterial
  );
  rightRoof.position.set(1.55, 3.85, 0);
  rightRoof.rotation.z = -0.48;
  house.add(rightRoof);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 2.2, 0.15),
    darkWoodMaterial
  );
  door.position.set(0, 1.1, 2.56);
  house.add(door);

  house.position.set(x, 0, z);
  house.scale.setScalar(scale);

  village.add(house);
}

function createLantern(x, z) {
  const lantern = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.13, 3, 6),
    darkWoodMaterial
  );
  pole.position.y = 1.5;
  lantern.add(pole);

  const lightBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.8, 0.65),
    warmLightMaterial
  );
  lightBox.position.y = 3.15;
  lantern.add(lightBox);

  lantern.position.set(x, 0, z);
  village.add(lantern);
}

function createFence(x, z, length, rotation = 0) {
  const fence = new THREE.Group();

  for (const y of [0.65, 1.35]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.16, 0.16),
      woodMaterial
    );
    rail.position.y = y;
    fence.add(rail);
  }

  fence.position.set(x, 0, z);
  fence.rotation.y = rotation;
  village.add(fence);
}

function createSign(x, z, label) {
  const sign = new THREE.Group();

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.1, 0.18),
    darkWoodMaterial
  );
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 2.8, 10), cedar);
  post.position.y = 1.4;
  sign.add(post);
  board.position.set(0, 2.12, 0.17);
  sign.add(board);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;

  const context = canvas.getContext('2d');
  context.fillStyle = '#e2c99c';
  context.font = 'bold 42px Georgia';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(label.toUpperCase(), 256, 64, 486);

  const texture = new THREE.CanvasTexture(canvas);

  const lettering = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 0.72),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true
    })
  );

  lettering.position.set(0, 2.12, 0.27);
  sign.add(lettering);

  sign.position.set(x, 0, z);
  scene.add(sign);
  addCircleCollider(worldColliders, x, z, 0.35);
}

function createPlatform(x, z, radius, color = 0x796b58) {
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.3, 12),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 1,
      flatShading: true
    })
  );

  platform.position.set(x, 0.08, z);
  village.add(platform);
}

// ============================
// VILLAGE GUIDE NPC
// ============================

const guide = buildVillager(guideDef).group;
guide.position.set(0, 0, -16);
scene.add(guide);
addCircleCollider(worldColliders, 0, -16, 0.7);

// ============================
// NPC INTERACTION UI
// ============================

const interactionStyle = document.createElement('style');

interactionStyle.textContent = `
  #interactionPrompt {
    display: none;
    position: absolute;
    bottom: 105px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(12, 17, 19, 0.88);
    border: 1px solid rgba(210, 177, 119, 0.7);
    color: #f1dfbd;
    padding: 12px 24px;
    font-family: Inter, sans-serif;
    letter-spacing: 2px;
    font-size: 13px;
    z-index: 20;
  }

  #dialogueBox {
    display: none;
    position: absolute;
    bottom: 30px;
    left: 50%;
    transform: translateX(-50%);
    width: min(650px, 85%);
    padding: 22px 26px;
    background: rgba(12, 16, 19, 0.96);
    border: 1px solid #98784d;
    color: #eee3d0;
    font-family: Inter, sans-serif;
    z-index: 30;
  }

  #dialogueName {
    color: #d7b77e;
    font-family: Georgia, serif;
    font-size: 18px;
    letter-spacing: 2px;
    margin-bottom: 12px;
  }

  #dialogueText {
    font-size: 15px;
    line-height: 1.7;
    min-height: 55px;
  }

  #dialogueHint {
    text-align: right;
    color: #bba47e;
    font-size: 11px;
    letter-spacing: 1.5px;
    margin-top: 15px;
  }
`;

document.head.appendChild(interactionStyle);

const interactionPrompt = document.createElement('div');
interactionPrompt.id = 'interactionPrompt';
interactionPrompt.textContent = 'E  —  TALK';
document.getElementById('game').appendChild(interactionPrompt);

const dialogueBox = document.createElement('div');
dialogueBox.id = 'dialogueBox';

dialogueBox.innerHTML = `
  <div id="dialogueName">VILLAGE GUIDE</div>
  <div id="dialogueText"></div>
  <div id="dialogueHint">PRESS E TO CONTINUE</div>
`;

document.getElementById('game').appendChild(dialogueBox);


const combatStyle = document.createElement('style');

combatStyle.textContent = `
  #combatHUD {
    display: none;
    position: absolute;
    top: 90px;
    left: 50%;
    transform: translateX(-50%);
    width: 280px;
    text-align: center;
    color: #f1dfbd;
    font-family: Inter, sans-serif;
    z-index: 15;
  }

  #enemyName {
    font-size: 13px;
    letter-spacing: 3px;
    margin-bottom: 8px;
  }

  #enemyHealthBackground, #playerHealthBackground {
    height: 9px;
    background: rgba(0,0,0,0.7);
    border: 1px solid #927c5c;
    overflow: hidden;
  }

  #enemyHealthFill {
    width: 100%;
    height: 100%;
    background: #a83b35;
    transition: width 0.15s;
  }

  #playerCombatHUD {
    position: absolute;
    bottom: 30px;
    left: 30px;
    color: #f1dfbd;
    font-family: Inter, sans-serif;
    font-size: 12px;
    letter-spacing: 2px;
    z-index: 15;
  }

  #playerHealthBackground {
    width: 190px;
    margin-top: 8px;
  }

  #playerHealthFill {
    width: 100%;
    height: 100%;
    background: #579b64;
    transition: width 0.15s;
  }

  #combatMessage {
    position: absolute;
    top: 45%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: #e8c68b;
    font-family: Georgia, serif;
    font-size: 25px;
    text-align: center;
    text-shadow: 0 2px 8px black;
    display: none;
    z-index: 25;
  }
`;

document.head.appendChild(combatStyle);

const combatHUD = document.createElement('div');
combatHUD.id = 'combatHUD';
combatHUD.innerHTML = `
  <div id="enemyName">FOREST IMP</div>
  <div id="enemyHealthBackground">
    <div id="enemyHealthFill"></div>
  </div>
`;

const playerCombatHUD = document.createElement('div');
playerCombatHUD.id = 'playerCombatHUD';
playerCombatHUD.innerHTML = `
  <div>VITALITY</div>
  <div id="playerHealthBackground">
    <div id="playerHealthFill"></div>
  </div>
  <div id="xpDisplay" style="margin-top:8px">XP: 0</div>
`;

const combatMessage = document.createElement('div');
combatMessage.id = 'combatMessage';

document.getElementById('game').append(
  combatHUD,
  playerCombatHUD,
  combatMessage
);


// ============================
// NPC DIALOGUE
// ============================

const guideDialogue = [
  "Ah... you must be the newcomer from the Church of AXIOM.",
  "Welcome to Shenlong Peak. I am one of the guides responsible for welcoming those assigned to our village.",
  "The journey here is not an easy one. The mountains are beautiful, but the forests beyond these walls are dangerous.",
  "For now, take some time to explore the village. Speak with the people here and learn your surroundings.",
  "When you are ready, return to me. Your life in Shenlong Peak begins today."
];

let dialogueIndex = 0;
let dialogueOpen = false;
let nearGuide = false;

let missionActive = false;
let missionExplored = false;
let missionCompleted = false;

let mission2Active = false;
let mission2Completed = false;
let mission2Enemies = [];

let dialogueMode = 'intro';

const missionObjective = document.querySelector(
  '#hud .mission div:last-child'
);

function startGuideDialogue() {
  dialogueIndex = 0;
  dialogueOpen = true;
  dialogueMode = 'intro';

  interactionPrompt.style.display = 'none';
  dialogueBox.style.display = 'block';

  document.getElementById('dialogueName').textContent = 'VILLAGE GUIDE';
  document.getElementById('dialogueText').textContent =
    guideDialogue[dialogueIndex];
}

function advanceGuideDialogue() {
  dialogueIndex++;

  if (dialogueIndex >= guideDialogue.length) {
    dialogueOpen = false;
    dialogueBox.style.display = 'none';

    if (!missionActive && !missionCompleted) {
      missionActive = true;

      if (missionObjective) {
        missionObjective.textContent =
          'Explore the village and report back to the guide.';
      }
    }

    return;
  }

  document.getElementById('dialogueText').textContent =
    guideDialogue[dialogueIndex];
}

const reportDialogue = [
  "Back already? I hope you took the time to look around.",
  "Good. Shenlong Peak will be your home for now. Learn its paths, its people, and its dangers.",
  "Your first steps here are complete. There is much more waiting for you."
];

let reportIndex = 0;

function startReportDialogue() {
  dialogueOpen = true;
  dialogueMode = 'report';
  reportIndex = 0;

  interactionPrompt.style.display = 'none';
  dialogueBox.style.display = 'block';

  document.getElementById('dialogueName').textContent = 'VILLAGE GUIDE';
  document.getElementById('dialogueText').textContent =
    reportDialogue[reportIndex];
}

function advanceReportDialogue() {
  reportIndex++;

  if (reportIndex >= reportDialogue.length) {
    dialogueOpen = false;
    dialogueBox.style.display = 'none';

    missionActive = false;
    missionCompleted = true;
    rpg.gain(60);
    rpg.add('tonic');

    if (missionObjective) {
      missionObjective.textContent = 'A New Beginning — COMPLETED';
    }

    return;
  }

  document.getElementById('dialogueText').textContent =
    reportDialogue[reportIndex];
}


const forestMissionDialogue = [
  "There is something troubling the forest east of the shrine.",
  "Several Forest Imps have been spotted near the mountain trail. They have begun attacking travellers.",
  "I need you to clear the area. Be careful — something stronger appears to be leading them.",
  "Defeat every creature you find and return to me. May the Dragon Emperor guide your steps."
];

const forestReportDialogue = [
  "You returned. And the forest is quiet again...",
  "You faced those creatures and survived. That is no small achievement for someone who has only just arrived.",
  "Take this as a reward for your courage. Your training in Shenlong Peak has truly begun."
];

let forestDialogueIndex = 0;
let forestReportIndex = 0;

function startForestMissionDialogue() {
  dialogueMode = 'mission2';
  forestDialogueIndex = 0;
  dialogueOpen = true;

  interactionPrompt.style.display = 'none';
  dialogueBox.style.display = 'block';

  document.getElementById('dialogueName').textContent = 'VILLAGE GUIDE';
  document.getElementById('dialogueText').textContent =
    forestMissionDialogue[forestDialogueIndex];
}

function advanceForestMissionDialogue() {
  forestDialogueIndex++;

  if (forestDialogueIndex >= forestMissionDialogue.length) {
    dialogueOpen = false;
    dialogueBox.style.display = 'none';

    mission2Active = true;

    // Restore vitality before the new mission.
    playerHealth = playerMaxHealth;
    updateCombatHUD();

    spawnForestMissionEnemies();

    if (missionObjective) {
      missionObjective.textContent =
        'Clear the forest: defeat 3 Forest Imps and the Alpha Imp.';
    }

    showCombatMessage('MISSION STARTED: FOREST CLEARING', 3);
    return;
  }

  document.getElementById('dialogueText').textContent =
    forestMissionDialogue[forestDialogueIndex];
}

function startForestReportDialogue() {
  dialogueMode = 'mission2report';
  forestReportIndex = 0;
  dialogueOpen = true;

  interactionPrompt.style.display = 'none';
  dialogueBox.style.display = 'block';

  document.getElementById('dialogueName').textContent = 'VILLAGE GUIDE';
  document.getElementById('dialogueText').textContent =
    forestReportDialogue[forestReportIndex];
}

function advanceForestReportDialogue() {
  forestReportIndex++;

  if (forestReportIndex >= forestReportDialogue.length) {
    dialogueOpen = false;
    dialogueBox.style.display = 'none';

    mission2Active = false;
    mission2Completed = true;
    domino.resetCorruption();

    rpg.gain(100);
    updateCombatHUD();

    if (missionObjective) {
      missionObjective.textContent =
        'Forest Clearing — COMPLETED';
    }

    showCombatMessage('MISSION COMPLETE  +100 BONUS XP', 4);
    return;
  }

  document.getElementById('dialogueText').textContent =
    forestReportDialogue[forestReportIndex];
}

// ============================
// PLAYER
// ============================

const player = new THREE.Group();
player.rotation.y = Math.PI;
scene.add(player);

let folio,frontier=null,regionId=0;
const rpg=createProgression((...args)=>{
  folio?.notify(...args);
  updateCombatHUD();
});
const hero=createHero(player,rpg);
function updateLocomotion(dt,distance){hero.update(dt,distance,isGuarding(),lighting.climate.raining,magic.infusion);}
document.getElementById('loading').classList.add('hidden');

// ============================
// MOVEMENT
// ============================

const keys = {};

window.addEventListener('keydown', (event) => {
  if(event.code.startsWith('Arrow')) event.preventDefault();
  keys[event.code] = true;
});

window.addEventListener('keyup', (event) => {
  keys[event.code] = false;
});

window.addEventListener('blur', () => {
  for (const code in keys) keys[code] = false;
});

let movementSpeed=8;
let isMoving = false;

let cameraYaw = 0;
let cameraPitch = 0.08;

let rightMouseDown = false;
let lastMouseX = 0;
let lastMouseY = 0;

renderer.domElement.addEventListener('contextmenu', (event) => {
  event.preventDefault();
});

renderer.domElement.addEventListener('mousedown', (event) => {
  if (event.button !== 2) return;

  rightMouseDown = true;
  lastMouseX = event.clientX;
  lastMouseY = event.clientY;
});

window.addEventListener('mouseup', (event) => {
  if (event.button === 2) {
    rightMouseDown = false;
  }
});

window.addEventListener('mousemove', (event) => {
  if (!rightMouseDown) return;

  const deltaX = event.clientX - lastMouseX;
  const deltaY = event.clientY - lastMouseY;

  cameraYaw -= deltaX * 0.005;
  cameraPitch -= deltaY * 0.003;

  cameraPitch = Math.max(-0.2, Math.min(0.55, cameraPitch));

  lastMouseX = event.clientX;
  lastMouseY = event.clientY;
});

// ============================
// THIRD-PERSON CAMERA
// ============================

const cameraDistance = 6.5;
const cameraShoulderOffset = 0.75;

function updateCamera(delta = 1) {
  if (cameraHook) { cameraHook(delta); return; }

  const right = new THREE.Vector3(
    Math.cos(cameraYaw),
    0,
    -Math.sin(cameraYaw)
  );

  const target = player.position.clone();
  target.y += 1.8;
  target.addScaledVector(right, 0.25);

  const desiredPosition = player.position.clone();

  desiredPosition.x += Math.sin(cameraYaw) * cameraDistance;
  desiredPosition.z += Math.cos(cameraYaw) * cameraDistance;

  desiredPosition.addScaledVector(right, cameraShoulderOffset);

  desiredPosition.y += 2.2 + Math.sin(cameraPitch) * cameraDistance;
  if (prologue && !dialogueOpen) {
    const approach=THREE.MathUtils.smoothstep(player.position.z-prologue.origin,-9,19)
      * (1-THREE.MathUtils.smoothstep(Math.abs(player.position.x),5,28))
      * Math.max(0,Math.cos(cameraYaw))**4;
    target.y+=1.41*approach;
    desiredPosition.y-=0.56*approach;
  }
  if (prologue && dialogueOpen) prologue.frameResident(player.position,target,desiredPosition);
  if(frontier?.speaker && dialogueOpen){
    const a=frontier.speaker;
    target.copy(a.position);
    target.z+=frontier.offset;
    target.y+=a.scale.y*2.22;
    const dir=player.position.clone().sub(target);
    dir.y=0;
    dir.normalize();
    desiredPosition.copy(target).addScaledVector(dir,3.55);
    desiredPosition.x+=1.65*dir.z;
    desiredPosition.z-=1.65*dir.x;
    desiredPosition.y+=0.31;
  }

  const smoothness = 1 - Math.exp(-8 * delta);
  camera.position.lerp(desiredPosition, smoothness);
  if (prologue) prologue.constrainCamera(camera,target);
  else if(frontier){
    const ray=new THREE.Ray(target,camera.position.clone().sub(target).normalize());
    const hit=new THREE.Vector3(),box=new THREE.Box3();
    for(const b of frontier.colliders){
      if(b.h<1.9)continue;
      box.min.set(b.minX,0,b.minZ);box.max.set(b.maxX,b.h,b.maxZ);
      if(ray.intersectBox(box,hit)&&hit.distanceTo(target)<camera.position.distanceTo(target))
        ray.at(Math.max(0.25,hit.distanceTo(target)-0.18),camera.position);
    }
  }
  if(!prologue)indoorCamera(camera.position);
  camera.lookAt(target);
}

// ============================
// GUIDE INTERACTION
// ============================


function updateGuideInteraction() {
  const distance = player.position.distanceTo(guide.position);

  if (missionActive && distance > 12) {
    missionExplored = true;
  }

  nearGuide = distance < 4;
  nearVillager = dialogueOpen ? null : findNearbyVillager();

  if (!nearGuide || dialogueOpen) {
    if (nearVillager) {
      interactionPrompt.textContent = 'E — TALK';
      interactionPrompt.style.display = 'block';
    } else {
      interactionPrompt.style.display = 'none';
    }
    return;
  }

  if (missionActive && missionExplored) {
    interactionPrompt.textContent = 'E — REPORT BACK';
  } else if (
    mission2Active &&
    mission2Enemies.length > 0 &&
    mission2Enemies.every(enemy => enemy.defeated)
  ) {
    interactionPrompt.textContent = 'E — REPORT FOREST CLEARING';
  } else if (
    missionCompleted &&
    !mission2Active &&
    !mission2Completed
  ) {
    interactionPrompt.textContent = 'E — NEW MISSION';
  } else if (!missionCompleted && !missionActive) {
    interactionPrompt.textContent = 'E — TALK';
  } else {
    interactionPrompt.style.display = 'none';
    return;
  }

  interactionPrompt.style.display = 'block';
}



window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyE' || event.repeat) return;

  if (dialogueOpen) {
    if (dialogueMode === 'villager') {
      closeVillagerDialogue();
    } else if (dialogueMode === 'trainer' || dialogueMode === 'story' || dialogueMode === 'riddle') {
      // Handled by the training / story / riddle listeners further down.
    } else if (dialogueMode === 'report') {
      advanceReportDialogue();
    } else if (dialogueMode === 'mission2') {
      advanceForestMissionDialogue();
    } else if (dialogueMode === 'mission2report') {
      advanceForestReportDialogue();
    } else {
      advanceGuideDialogue();
    }

    return;
  }

  if (!nearGuide) {
    if (nearVillager) startVillagerDialogue(nearVillager);
    return;
  }

  if (missionActive && missionExplored) {
    startReportDialogue();
  } else if (
    mission2Active &&
    mission2Enemies.length > 0 &&
    mission2Enemies.every(enemy => enemy.defeated)
  ) {
    startForestReportDialogue();
  } else if (
    missionCompleted &&
    !mission2Active &&
    !mission2Completed
  ) {
    startForestMissionDialogue();
  } else if (!missionCompleted && !missionActive) {
    startGuideDialogue();
  }
});


// ============================
// VILLAGE ASSET LOADING
// ============================

const villageAssetLoader = new GLTFLoader();
const villageModels = {};

const villageModelFiles = {
  gate: 'ToriGate.gltf',
  roadCorner: 'Road_Corner_Open.gltf',
  roadCross: 'Road_Cross.gltf',
  roadEnd: 'Road_End_S.gltf',
  fence: 'Fence_Wood.gltf',
  marketStall: 'MarketStall_Table_Flat.gltf',
  plumTree: 'Tree_RedPlum.gltf',
  barrel: 'Barrel.gltf',
  basket: 'Basket_L.gltf',
  pot: 'CeremicPot.gltf',
  crate: 'WoodenCrate_L.gltf',
  box: 'WoodenBox.gltf'
};

function loadVillageModel(name, file) {
  return new Promise((resolve, reject) => {
    villageAssetLoader.load(
      `/models/village/${file}`,
      (gltf) => {
        villageModels[name] = gltf.scene;
        console.log(`Village asset loaded: ${name}`);
        resolve(gltf.scene);
      },
      undefined,
      (error) => {
        console.error(`Failed to load ${name}:`, error);
        reject(error);
      }
    );
  });
}

async function loadVillageAssets() {
  const results = await Promise.allSettled(
    Object.entries(villageModelFiles).map(([name, file]) =>
      loadVillageModel(name, file)
    )
  );

  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.warn(
        `Asset unavailable: ${Object.keys(villageModelFiles)[index]}`
      );
    }
  });

  console.log('Village asset loading finished.');
}

function placeVillageModel(name, x, y, z, scale = 1, rotation = 0) {
  const original = villageModels[name];

  if (!original) {
    console.warn(`Model not available: ${name}`);
    return null;
  }

  const model = original.clone();

  model.position.set(x, y + terrain.heightAt(x, z), z);
  model.scale.setScalar(scale);
  model.rotation.y = rotation;

  model.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  villageModelsGroup.add(model);
  registerModelCollider(model, COLLIDER_KINDS[name] || 'box');

  return model;
}


 // ============================
 // SHENLONG PEAK - PROPER VILLAGE
 // ============================

// Create a house with consistent size and correct ground placement.
function placeHouse(x, z, rotation = 0, size = 9) {
  const house=new THREE.Group();
  house.position.set(x,0,z);
  house.rotation.y=rotation;
  villageModelsGroup.add(house);
  const c=Math.cos(rotation),sn=Math.sin(rotation);
  shell(house,size*0.83,size*0.75,4,2.2,wallMaterial,(u,v,w,d)=>{
    const cx=x+c*u+sn*v,cz=z-sn*u+c*v;
    const dx=(Math.abs(c*w)+Math.abs(sn*d))/2;
    const dz=(Math.abs(sn*w)+Math.abs(c*d))/2;
    addBoxCollider(villageColliders,cx-dx,cx+dx,cz-dz,cz+dz);
  });
  const k=kit(house);
  roof(house,k,0,4,size*0.51,size*0.46,2.2,1.85,0.18,jade);
  for(const side of [-1,1]){
    k.lantern(side*1.65,3.14,size*0.375+0.62,0.66);
    k.cube(cedar,side*size*0.404,2,size*0.375,0.32,4,0.4);
    k.cube(lamp,side*size*0.285,2.1,size*0.375+0.14,1.45,1.42,0.06);
    for(const i of [-1,0,1]) k.cube(cedar,side*size*0.285+i*0.7,2.1,size*0.375+0.2,0.09,1.58,0.1);
  }
  k.finish();
  return house;
}

// ============================
// VILLAGE DETAILS
// ============================

function addLantern(x, z) {
  const lantern = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.13, 3, 6),
    darkWoodMaterial
  );
  pole.position.y = 1.5;
  lantern.add(pole);

  const lightBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.8, 0.65),
    warmLightMaterial
  );
  lightBox.position.y = 3.15;
  lantern.add(lightBox);

  lantern.position.set(x, 0, z);
  lantern.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  villageModelsGroup.add(lantern);

  addCircleCollider(villageColliders, x, z, 0.3);
}

function addWell(x, z) {
  const well = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.6, 1, 14),
    stoneMaterial
  );
  ring.position.y = 0.5;
  well.add(ring);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.2, 0.05, 14),
    new THREE.MeshStandardMaterial({ color: 0x2f5f78, roughness: 0.3 })
  );
  water.position.y = 0.92;
  well.add(water);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 2.6, 0.22),
      woodMaterial
    );
    post.position.set(side * 1.35, 1.8, 0);
    well.add(post);
  }

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 1.1, 4),
    roofMaterial
  );
  roof.position.y = 3.6;
  roof.rotation.y = Math.PI / 4;
  well.add(roof);

  well.position.set(x, 0, z);
  well.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  villageModelsGroup.add(well);

  addCircleCollider(villageColliders, x, z, 1.9);
}

function addVillageDetails() {
  // Lanterns along the main road.
  for (let z = -4; z >= -104; z -= 20) {
    addLantern(-7.5, z);
    addLantern(7.5, z);
  }

  // Well in the village square.
  addWell(0, -31);

  // Clutter by the house doors.
  const clutter = [
    ['barrel', -25.5, -2], ['crate', -25.5, -26],
    ['barrel', -25.5, -52], ['pot', -25.5, -78],
    ['basket', 25.5, -2], ['pot', 25.5, -26],
    ['barrel', 25.5, -52], ['crate', 25.5, -78]
  ];

  clutter.forEach(([name, x, z]) => {
    placeVillageModel(name, x, 0, z+2.3, 1.2, Math.random() * Math.PI);
  });

  // A few more trees.
  [[-14, 4], [14, 4], [-28, -102], [28, -102]].forEach(([x, z]) => {
    placeVillageModel('plumTree', x, 0, z, 1.8);
  });
}

// ============================
// VILLAGERS
// ============================

const villagers = [];
let nearVillager = null;
let talkingVillager = null;

function createVillagers() {
  const defs = [
    // Market stalls
    { name: 'MERCHANT', x: -12, z: -23, robe: 0x7a4b3a, accent: 0xd2a24c, hat: true, facing: Math.PI / 2,
      lines: ['Fresh goods, straight from the valley!', 'Business has been slow since the imps started troubling the trails.'] },
    { name: 'MERCHANT', x: 12, z: -17, robe: 0x4f6a5a, accent: 0xe0c27a, facing: -Math.PI / 2,
      lines: ['Tea, rice, and dried plums. Take your pick, traveller.', 'The Dragon Emperor keeps this village safe. We only have to keep it fed.'] },
    { name: 'BAKER', x: -12, z: -46, robe: 0xb8a27a, accent: 0xf1e6c8, facing: Math.PI / 2,
      lines: ['Steamed buns, still warm!', 'Come back when you have some coin.'] },
    { name: 'POTTER', x: 12, z: -40, robe: 0x6b5442, accent: 0xc98c5a, facing: -Math.PI / 2,
      lines: ['Every pot here was shaped by hand.', 'Mind the barrels. The last traveller knocked one over.'] },

    // Gate guards
    { name: 'GATE GUARD', x: -7.5, z: 9, robe: 0x2f3a46, accent: 0x8a2f2f, prop: 'spear', facing: 0,
      lines: ['Welcome to Shenlong Peak. Keep your blade sheathed inside the village.', 'Nothing gets past this gate without us noticing.'] },
    { name: 'GATE GUARD', x: 7.5, z: 9, robe: 0x2f3a46, accent: 0x8a2f2f, prop: 'spear', facing: 0,
      lines: ['Stay on the road if you head north. The forest is not safe.', 'The imps have never reached the village. Not yet.'] },

    // Shrine keeper
    { name: 'SHRINE KEEPER', x: -6, z: -135, robe: 0xd8d2c0, accent: 0xa83b35, prop: 'staff', facing: 0,
      lines: ['Beyond this gate lies the old shrine. The forest begins on the eastern path.', 'Strike carefully. Power spreads from one foe to the next, and the forest remembers it.'] },

    // Wanderers
    { name: 'FARMER', kind:'fox', x: -4, z: -6, robe: 0x6d7a45, accent: 0xd8c27a, prop: 'basket', speed: 1.1,
      route: [[-4, -6], [-4, -58], [4, -58], [4, -6]],
      lines: ['The harvest is good this year.', 'I walk this road every day. You get used to the mountains.'] },
    { name: 'ELDER', x: 5, z: -70, robe: 0x5b4a6b, accent: 0xcfc3a1, hair: 0xe0dccc, prop: 'staff', speed: 0.7,
      route: [[5, -70], [5, -90], [-5, -90], [-5, -70]],
      lines: ['I have watched this village for sixty winters.', 'The mountain is old. Respect it and it will respect you.'] },
    { name: 'CHILD', x: -15, z: -30, robe: 0xb8553f, accent: 0xf0d27a, scale: 0.65, speed: 2.2,
      route: [[-15, -30], [-8, -36], [-15, -42], [-9, -26]],
      lines: ['Are you a real swordsman?', 'Last time I saw an imp I ran all the way home!'] },
    { name: 'CHILD', x: 10, z: -30, robe: 0x3f7a8a, accent: 0xf0d27a, scale: 0.65, speed: 2.0,
      route: [[10, -30], [16, -34], [10, -38], [15, -27]],
      lines: ['Catch me if you can!', 'Do you want to see my wooden sword?'] },

    // Two neighbours chatting near the well
    { name: 'VILLAGER', x: 8.5, z: -27, robe: 0x8a6f4e, accent: 0xd6c08a, facing: Math.PI / 2,
      lines: ['Another quiet day. The best kind.'] },
    { name: 'VILLAGER', x: 10.5, z: -27, robe: 0x4b6a7a, accent: 0xd6c08a, facing: -Math.PI / 2,
      lines: ['They say the guide has new work for newcomers.'] }
  ];

  defs.forEach((def, i) => {
    const spot = findFreeSpot(def.x, def.z, 0.6);
    const { group } = buildVillager(def);

    group.position.set(spot.x, 0, spot.z);
    villageModelsGroup.add(group);

    villagers.push({
      name: def.name,
      group,
      lines: def.lines,
      lineIndex: 0,
      route: def.route || null,
      target: 1,
      pause: 0,
      speed: def.speed ?? 1.1,
      radius: 0.5 * (def.scale ?? 1),
      phase: i * 1.7
    });
  });
}

function findNearbyVillager() {
  let best = null;
  let bestDistance = 3.2;

  for (const v of villagers) {
    const d = Math.hypot(
      player.position.x - v.group.position.x,
      player.position.z - v.group.position.z
    );
    if (d < bestDistance) { bestDistance = d; best = v; }
  }

  return best;
}

function startVillagerDialogue(v) {
  dialogueOpen = true;
  dialogueMode = 'villager';
  talkingVillager = v;

  interactionPrompt.style.display = 'none';
  dialogueBox.style.display = 'block';

  document.getElementById('dialogueName').textContent = v.name;
  document.getElementById('dialogueText').textContent =
    v.lines[v.lineIndex++ % v.lines.length];
}

function closeVillagerDialogue() {
  dialogueOpen = false;
  dialogueBox.style.display = 'none';
  talkingVillager = null;
}

function resolveAgainstVillagers(position, radius) {
  for (const v of villagers) {
    const dx = position.x - v.group.position.x;
    const dz = position.z - v.group.position.z;
    const min = radius + v.radius;
    const d2 = dx * dx + dz * dz;

    if (d2 < min * min) {
      const d = Math.sqrt(d2) || 0.0001;
      const push = min - d;
      position.x += (dx / d) * push;
      position.z += (dz / d) * push;
    }
  }
}

function updateVillagers(delta, elapsed) {
  if (talkingVillager && !dialogueOpen) talkingVillager = null;

  for (const v of villagers) {
    const pos = v.group.position;
    animateFace(v.group, elapsed, talkingVillager === v && dialogueOpen);
    const startX = pos.x, startZ = pos.z;

    if (v === talkingVillager) {
      v.group.rotation.y = Math.atan2(
        player.position.x - pos.x,
        player.position.z - pos.z
      );
    } else if (v.route) {
      if (v.pause > 0) {
        v.pause -= delta;
      } else {
        const [tx, tz] = v.route[v.target];
        const dx = tx - pos.x;
        const dz = tz - pos.z;
        const dist = Math.hypot(dx, dz);
        const playerDist = Math.hypot(
          player.position.x - pos.x,
          player.position.z - pos.z
        );

        if (dist < 0.5) {
          v.target = (v.target + 1) % v.route.length;
          v.pause = 1 + Math.random() * 3;
        } else if (playerDist > 1.5) {
          pos.x += (dx / dist) * v.speed * delta;
          pos.z += (dz / dist) * v.speed * delta;
          v.group.rotation.y = Math.atan2(dx, dz);
          resolveCollisions(pos, v.radius);
        }
      }
    }

    pos.y = terrain.heightAt(pos.x, pos.z);
    poseActor(v.group, elapsed + v.phase, delta, Math.hypot(pos.x - startX, pos.z - startZ));
  }
}

function buildShenlongVillage() {
  villageModelsGroup.clear();
  villageColliders.length = 0;
  villagers.length = 0;

  // --------------------------------
  // CENTRAL VILLAGE SQUARE
  // --------------------------------

  // Main village entrance.
  placeVillageModel('gate', 0, 0, 12, 1.6);

  // --------------------------------
  // HOUSES - LEFT STREET
  // --------------------------------

  placeHouse(-32, -2, Math.PI / 2, 10);
  placeHouse(-32, -26, Math.PI / 2, 10);
  placeHouse(-32, -52, Math.PI / 2, 10);
  placeHouse(-32, -78, Math.PI / 2, 10);

  // --------------------------------
  // HOUSES - RIGHT STREET
  // --------------------------------

  placeHouse(32, -2, -Math.PI / 2, 10);
  placeHouse(32, -26, -Math.PI / 2, 10);
  placeHouse(32, -52, -Math.PI / 2, 10);
  placeHouse(32, -78, -Math.PI / 2, 10);

  // --------------------------------
  // OUTER RESIDENTIAL HOUSES
  // --------------------------------

  placeHouse(-52, -16, Math.PI / 2, 9);
  placeHouse(-52, -62, Math.PI / 2, 9);
  placeHouse(52, -16, -Math.PI / 2, 9);
  placeHouse(52, -62, -Math.PI / 2, 9);

  // --------------------------------
  // BACK ROW OF HOUSES
  // --------------------------------

  placeHouse(-17, -96, 0, 10);
  placeHouse(17, -96, 0, 10);

  // --------------------------------
  // MARKETPLACE
  // --------------------------------

  placeVillageModel('marketStall', -12, 0, -20, 1.5);
  placeVillageModel('marketStall', 12, 0, -20, 1.5, Math.PI);

  placeVillageModel('marketStall', -12, 0, -43, 1.5);
  placeVillageModel('marketStall', 12, 0, -43, 1.5, Math.PI);

  placeVillageModel('barrel', -17, 0, -16, 1.2);
  placeVillageModel('barrel', 17, 0, -16, 1.2);

  placeVillageModel('basket', -8, 0, -16, 1.2);
  placeVillageModel('pot', 8, 0, -16, 1.2);

  placeVillageModel('crate', -17, 0, -47, 1.2);
  placeVillageModel('box', 17, 0, -47, 1.2);

  // --------------------------------
  // VILLAGE LANDMARKS
  // --------------------------------

  // (Ryujin's Chief Hall is built separately in buildChiefHall(),
  // west of the main road at z = -115, so the first imp's spawn
  // area at z = -125 stays open ground.)

  // Shrine entrance.
  placeVillageModel('gate', 0, 0, -140, 1.5);

  // --------------------------------
  // TREES AROUND THE VILLAGE
  // --------------------------------

  const treePositions = [
    [-65, 5], [65, 5],
    [-65, -35], [65, -35],
    [-65, -85], [65, -85],
    [-45, -115], [45, -115],
    [-20, -130], [20, -130]
  ];

  treePositions.forEach(([x, z]) => {
    placeVillageModel('plumTree', x, 0, z, 1.8);
  });

  // --------------------------------
  // FENCES
  // --------------------------------

  placeVillageModel('fence', -45, 0, -5, 1.2);
  placeVillageModel('fence', -45, 0, -13, 1.2);
  placeVillageModel('fence', 45, 0, -5, 1.2);
  placeVillageModel('fence', 45, 0, -13, 1.2);

  placeVillageModel('fence', -45, 0, -78, 1.2);
  placeVillageModel('fence', 45, 0, -78, 1.2);

  // --------------------------------
  // EXTRA DETAIL: lanterns, well, clutter, villagers
  // --------------------------------

  addVillageDetails();
  createVillagers();

  // The first imp may have been positioned before colliders existed.
  if (!impDefeated) {
    const spot = findFreeSpot(FIRST_IMP_SPAWN.x, FIRST_IMP_SPAWN.z, 0.8);
    imp.position.set(spot.x, 0, spot.z);
  }

  console.log('Shenlong Peak village constructed.');
}

// --------------------------------
// LOAD AND BUILD VILLAGE
// --------------------------------

loadVillageAssets().then(() => {
  buildShenlongVillage();
  village.visible = false;

  console.log('Shenlong Peak is ready!');
}).catch((error) => {
  console.error('Village construction failed:', error);
});


 // ============================
 // AXIOM COMBAT SYSTEM - V1
 // ============================

const imp = buildImp();

const impDark = new THREE.MeshStandardMaterial({
  color: 0x283b2b,
  roughness: 1
});

const impEyes = new THREE.MeshStandardMaterial({
  color: 0xff382e,
  emissive: 0xaa1100,
  emissiveIntensity: 2
});

// Spawn points (always validated against colliders before use).
const FIRST_IMP_SPAWN = { x: 0, z: -125 };

// Open clearing inside the east forest (see buildImpClearing).
const MISSION_IMP_SPAWNS = [
  { x: 76, z: -146, alpha: false },
  { x: 90, z: -143, alpha: false },
  { x: 80, z: -158, alpha: false },
  { x: 90, z: -160, alpha: true }
];

const enemyRadius = (enemy) => 0.7 * (enemy.model.scale.x || 1);

imp.position.set(FIRST_IMP_SPAWN.x, 0, FIRST_IMP_SPAWN.z);
scene.add(imp);

// Combat stats.
let impHealth = 100;
const impMaxHealth = 100;

let playerHealth = 100;
let playerMaxHealth=100;
const staminaBar=document.createElement('div');
staminaBar.id='staminaBar';
const staminaLabel=document.createElement('div');
staminaLabel.style.marginTop='7px';
playerCombatHUD.append(staminaLabel,staminaBar);
let attackCooldown = 0;
let enemyAttackCooldown = 0;

let impDefeated = false;
let combatStarted = false;
let combatMessageTimer = 0;

const impSpeed = 2.8;
const impAttackRange = 2.5;

// Update health displays.
function updateCombatHUD() {
  document.getElementById('enemyHealthFill').style.width =
    `${Math.max(0, impHealth / impMaxHealth * 100)}%`;

  document.getElementById('playerHealthFill').style.width =
    `${Math.max(0, playerHealth / playerMaxHealth * 100)}%`;

  document.getElementById('xpDisplay').textContent =
    `LV ${rpg.level}   ·   ${rpg.xp} / ${rpg.needed} XP`;
}

function showCombatMessage(message, duration = 2) {
  combatMessage.textContent = message;
  combatMessage.style.display = 'block';
  combatMessageTimer = duration;
}

// Player sword attack.

// ============================
// DOMINO PROTOCOL (DRAGON RESONANCE) INTEGRATION
// Logic lives in ./domino.js; this is the glue to the existing combat state.
// ============================

// The original test Imp is stored in loose variables. This adapter makes it
// look like a mission enemy so resonance can treat both the same way.
const impEnemy = {
  name: 'FOREST IMP',
  model: imp,
  maxHealth: impMaxHealth,
  get health() { return impHealth; },
  set health(value) { impHealth = value; },
  get defeated() { return impDefeated; }
};

// Applies damage through the game's existing HUD + defeat handling.
// Returns true when this damage killed the enemy.
function dealDominoDamage(enemy, amount) {
  if (!enemy || enemy.defeated) return false;

  enemy.health = Math.max(0, enemy.health - amount);

  if(enemy.regional){
    if(enemy.health<=0)defeatMissionEnemy(enemy);
  } else if (enemy === impEnemy) {
    updateCombatHUD();
    if (enemy.health <= 0) defeatImp();
  } else {
    updateMissionEnemyHUD();
    if (enemy.health <= 0) defeatMissionEnemy(enemy);
  }

  return enemy.health <= 0;
}

const domino = createDominoProtocol({
  scene,
  root: document.getElementById('game'),
  getPlayer: () => player,
  getEnemies: () => getLiveEnemies(),
  extraStagger:()=>stats().stagger,
  dealDamage: dealDominoDamage,
  addXP: (amount) => {
    rpg.gain(amount);
    updateCombatHUD();
  }
});

const cuts={
  basic:[9,1,1,0.65], heavy:[32,2,1,0.95], triple:[30,0.8,3,0.96],
  whirl:[40,1.45,1,1.18], fury:[55,1.14,5,1.68]
};
let sequence=null;
function performAttack(kind='basic'){
  if(attackCooldown>0||dialogueOpen||playerHealth<=0||playerRecovering||prologue||folio.active)return;
  if(rpg.rush||magic.active("casting"))return;
  if(!rpg.weapon) return folio.notify('Equip a weapon at the forge or in your pack.');
  if(kind!=='basic'&&!rpg.has(kind))return folio.notify('Learn this technique in Skills.');
  if(kind==='fury'&&rpg.fury>0)return folio.notify('Dragon’s Fury · '+Math.ceil(rpg.fury)+'s');
  const [cost,mult,count,cd]=cuts[kind];
  if(!rpg.spend(cost))return folio.notify('Recover stamina');
  const counter=kind==='basic' && rpg.counter>0;
  rpg.counter=0;
  attackCooldown=cd*(kind==='basic'&&rpg.has('quick')?0.7:1)*(rpg.weapon==='cleaver'?1.15:1);
  if(kind==='fury')rpg.fury=12;
  const period=Math.min(attackCooldown/count,kind==='heavy' ? .77 : .54);
  sequence={kind,mult:counter?2:mult,remaining:count,t:period/2,period,weapon:rpg.weapon,windup:true};
  hero.play(kind,period);
}
function swing(dt){
  if(!sequence)return;
  if(playerRecovering||dialogueOpen||playerHealth<=0||sequence.weapon!==rpg.weapon||rpg.rush){sequence=null;return;}
  sequence.t-=dt;
  if(sequence.t>0)return;
  const {kind,mult,period}=sequence;
  sequence.t+=period/2;
  sequence.windup=!sequence.windup;
  if(sequence.windup){
    hero.play(kind,period);
    return;
  }
  if(--sequence.remaining===0)sequence=null;
  const forward=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
  if(!regionId && trainingStrike(forward))return;
  const area=kind==='whirl'||kind==='fury';
  const crit=Math.random()*100<stats().crit;
  const damage=Math.round(stats().attack*mult*(crit?(rpg.has('precision')?2:1.5):1));
  if(ryuHit(forward,damage+(magic.active("infuse")?stats().bolt:0),area?6:4.5,area?-2:0.1))return;
  const targets=getLiveEnemies().filter(enemy=>{
    const dir=enemy.model.position.clone().sub(player.position);
    dir.y=0;
    return dir.length()<=(area?5.6:4)&&(area||forward.dot(dir.normalize())>0.15);
  }).sort((a,b)=>flatDist(player.position,a.model.position)-flatDist(player.position,b.model.position));
  for(const target of targets){
    if(!target.defeated){
      domino.resolveHit(target,damage);
      magic.strike(target.model.position,stats().bolt);
    }
    if(!area)break;
  }
  if(crit&&targets.length)folio.notify('Critical strike');
}
const dashDirection=new THREE.Vector3();
function castArt(row){
  const [id,name,key,cost]=row;
  if(key!=='B' && !rpg.has(id))return folio.notify('Learn '+name+' in K · Magic');
  if(magic.active(id))return folio.notify(name+' · '+Math.ceil(magic.remaining(id))+'s');
  if(magic.active('casting')||attackCooldown>0||sequence||rpg.rush||cameraHook)return;
  if(spirit<cost)return folio.notify('Not enough spirit');
  if(id==='mend' && playerHealth>=playerMaxHealth)return folio.notify('Already at full health');
  if(id==='breathe' && rpg.stamina>=stats().stamina)return folio.notify('Stamina is full');
  if(!magic.cast(row,stats().bolt,dashDirection,pos=>{
    if(!regionId&&!summitActive)terrain.impact(pos);
  }))return folio.notify('No target in range');
  spirit-=cost;
  if(id==='mend')playerHealth=Math.min(playerMaxHealth,playerHealth+26+2*(rpg.attributes.Spirit-1));
  if(id==='breathe')rpg.stamina=Math.min(stats().stamina,rpg.stamina+40);
  if(key==='B'){
    hero.play(id,.67);
    attackCooldown=.67;
  }
  updateCombatHUD();
  updateAttrHUD();
  folio.notify(name);
}

function technique(code){
  if(dialogueOpen||playerRecovering||playerHealth<=0||prologue)return;
  const row=[...basics,...(arts[rpg.weapon]??[])].find(spell=>code==='Key'+spell[2]||code==='Digit'+spell[2]);
  if(row)return castArt(row);
  const attack={Digit1:'heavy',Digit2:'triple',Digit3:'whirl',Digit4:'fury'}[code];
  if(attack)return performAttack(attack);
  const skill={Digit5:'shield',Digit6:'dash',KeyV:'sense',Space:'roll'}[code];
  if(!skill)return;
  if(skill!=='roll'&&!rpg.has(skill))return folio.notify('Learn this art in Skills.');
  const cost={shield:25,dash:20,sense:10,roll:0}[skill];
  if(spirit<cost)return folio.notify('Not enough spirit');
  if(skill==='shield'){
    if(rpg.ward&&rpg.shield)return;
    rpg.shield=stats().absorb;
    rpg.ward=8;
  }else if(skill==='sense'){
    rpg.sense=10;
  }else{
    if(rpg.roll>0||magic.active('impact')||rpg.rush)return;
    const magic=skill==='dash';
    if(!magic&&!rpg.spend(23))return folio.notify('Recover stamina');
    rpg.roll=stats().dodge;
    rpg.rush=magic?0.44:rpg.has('swift')?0.34:0.25;
    rpg.iframes=rpg.rush+(rpg.has('grace')?0.18:0);
    dashDirection.set(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
    hero.play('roll',rpg.rush);
  }
  spirit-=cost;
  updateAttrHUD();
}

function defeatImp() {
  if (impDefeated) return;

  impDefeated = true;
  imp.visible = false;

  rpg.gain(25);
  rpg.add('ore');

  updateCombatHUD();

  showCombatMessage('FOREST IMP DEFEATED  +25 XP', 4);

  console.log('Forest Imp defeated. 25 XP awarded.');
}


function spawnForestMissionEnemies() {
  // Fresh enemies: reset corruption and any stale resonance state.
  domino.resetForMission();

  // Remove any previous mission enemies.
  mission2Enemies.forEach(enemy => scene.remove(enemy.model));
  mission2Enemies = [];

  MISSION_IMP_SPAWNS.forEach((position) => {
    const model = buildImp();
    const spot = findFreeSpot(position.x, position.z, position.alpha ? 1.2 : 0.8);

    model.position.set(spot.x, 0, spot.z);
    model.scale.setScalar(position.alpha ? 1.4 : 1);
    model.visible = true;

    scene.add(model);

    mission2Enemies.push({
      model,
      name: position.alpha ? 'ALPHA IMP' : 'FOREST IMP',
      health: position.alpha ? 200 : 100,
      maxHealth: position.alpha ? 200 : 100,
      damage: position.alpha ? 15 : 10,
      speed: position.alpha ? 2.2 : 2.8,
      attackCooldown: 0,
      defeated: false,
      xpReward: position.alpha ? 60 : 25
    });
  });

  console.log('Forest Clearing enemies spawned:', mission2Enemies.length);
}

function defeatMissionEnemy(enemy) {
  if (enemy.defeated) return;

  enemy.defeated = true;
  enemy.model.visible = false;

  rpg.gain(enemy.xpReward);
  rpg.add('ore');
  rpg.add('tea');

  updateCombatHUD();

  showCombatMessage(
    `${enemy.name} DEFEATED  +${enemy.xpReward} XP`,
    2.5
  );

  console.log(`${enemy.name} defeated.`);
}

function updateMissionEnemyHUD() {
  if (!mission2Active) return;

  let nearestEnemy = null;
  let nearestDistance = Infinity;

  mission2Enemies.forEach(enemy => {
    if (enemy.defeated) return;

    const distance = player.position.distanceTo(enemy.model.position);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestEnemy = enemy;
    }
  });

  if (!nearestEnemy || nearestDistance > 22) {
    combatHUD.style.display = 'none';
    return;
  }

  combatHUD.style.display = 'block';

  document.getElementById('enemyName').textContent =
    nearestEnemy.name;

  document.getElementById('enemyHealthFill').style.width =
    `${Math.max(0, nearestEnemy.health / nearestEnemy.maxHealth * 100)}%`;
}

function updateMissionEnemies(delta) {
 if (!mission2Active || playerRecovering || playerHealth <= 0) return;

  mission2Enemies.forEach(enemy => {
    if (enemy.defeated) return;

    enemy.attackCooldown = Math.max(
      0,
      enemy.attackCooldown - delta
    );

    // Staggered by a chain reaction: no movement or attacks.
    if (domino.isStaggered(enemy)) return;

    const direction = new THREE.Vector3()
      .subVectors(player.position, enemy.model.position);

    direction.y = 0;

    const distance = direction.length();

    if (distance < 22) {
      if (distance > 2.5) {
        direction.normalize();

        enemy.model.position.addScaledVector(
          direction,
          enemy.speed * domino.getEnemySpeedMultiplier() * delta
        );

        resolveCollisions(enemy.model.position, enemyRadius(enemy));

        enemy.model.rotation.y = Math.atan2(
          direction.x,
          direction.z
        );
      }

      if (
        distance <= 2.5 &&
        enemy.attackCooldown <= 0
      ) {
        enemy.attackCooldown = 1.5;

        const hit = applyGuard(
          Math.round(enemy.damage * domino.getEnemyDamageMultiplier())
        );

        playerHealth = Math.max(0, playerHealth - hit);

        updateCombatHUD();

        showCombatMessage(
          `${isGuarding() ? 'GUARDED ' : ''}-${hit} VITALITY`,
          0.8
        );

        if (playerHealth <= 0) {
          showCombatMessage('YOU HAVE FALLEN', 5);
        }
      }
    }
  });

  updateMissionEnemyHUD();
}

// Enemy AI and combat updates.
function updateCombat(delta) {
  if (playerRecovering) return;
  enemyAttackCooldown = Math.max(0, enemyAttackCooldown - delta);

  if (combatMessageTimer > 0) {
    combatMessageTimer -= delta;

    if (combatMessageTimer <= 0) {
      combatMessage.style.display = 'none';
    }
  }

  if (impDefeated || playerHealth <= 0) return;

  // Staggered by a chain reaction: no movement or attacks.
  if (domino.isStaggered(impEnemy)) return;

  const direction = new THREE.Vector3()
    .subVectors(player.position, imp.position);

  direction.y = 0;

  const distance = direction.length();

  // Activate combat when the player approaches.
  if (distance < 22) {
    if (!combatStarted) {
      combatStarted = true;
      combatHUD.style.display = 'block';
      showCombatMessage('A FOREST IMP APPROACHES', 2.5);
    }

    // Move towards the player.
    if (distance > impAttackRange) {
      direction.normalize();

      imp.position.addScaledVector(
        direction,
        impSpeed * domino.getEnemySpeedMultiplier() * delta
      );

      resolveCollisions(imp.position, 0.7);

      imp.rotation.y = Math.atan2(
        direction.x,
        direction.z
      );
    }

    // Attack the player.
    if (
      distance <= impAttackRange &&
      enemyAttackCooldown <= 0
    ) {
      enemyAttackCooldown = 1.4;

      const impDamage = applyGuard(
        Math.round(10 * domino.getEnemyDamageMultiplier())
      );
      playerHealth = Math.max(0, playerHealth - impDamage);

      updateCombatHUD();

      showCombatMessage(`-${impDamage} VITALITY`, 0.8);

      if (playerHealth <= 0) {
        showCombatMessage('YOU HAVE FALLEN', 5);
      }
    }
  }
}

// F key triggers sword attack.
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyF' && !event.repeat) {
    performAttack();
  }
});

updateCombatHUD();


// ============================================
// AXIOM - HEALER & TELEPORTATION RECOVERY
// ============================================

// Recovery destination
const healerHousePosition = new THREE.Vector3(-25, 0, -39);

// Recovery state
let playerRecovering = false;
let recoveryTimer = 0;
let recoveryPhase = 'none';
let recoveryParticles = null;
let recoveryParticleMaterial = null;

// Screen fade
const recoveryOverlay = document.createElement('div');

recoveryOverlay.id = 'recoveryOverlay';

recoveryOverlay.style.cssText = `
  position: absolute;
  inset: 0;
  background: #050b13;
  opacity: 0;
  pointer-events: none;
  z-index: 100;
  transition: opacity 0.8s ease;
`;

document.getElementById('game').appendChild(recoveryOverlay);

// Recovery message
const recoveryText = document.createElement('div');

recoveryText.style.cssText = `
  position: absolute;
  top: 42%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #e8d4a7;
  font-family: Georgia, serif;
  font-size: 25px;
  letter-spacing: 3px;
  text-align: center;
  text-shadow: 0 0 20px #d9ad63;
  z-index: 110;
  display: none;
  width: 90%;
`;

recoveryText.textContent = 'THE HEALER HAS RESTORED YOUR VITALITY';

document.getElementById('game').appendChild(recoveryText);


// --------------------------------------------
// CREATE HEALER NPC
// --------------------------------------------

const healer = buildVillager(healerDef).group;
healer.position.set(-25, 0, -31.5);
addCircleCollider(worldColliders, -25, -31.5, 0.7);
scene.add(healer);

// --------------------------------------------
// CREATE HEALER'S HOUSE
// --------------------------------------------

function createHealerHouse() {
  const house = new THREE.Group();

  const wall = new THREE.MeshStandardMaterial({ ...stoneMaps, color: 0xd9cfb0 });
  shell(house,9,8,5,1.85,wall,(x,z,w,d)=>
    addBoxCollider(worldColliders,x-25-w/2,x-25+w/2,z-39-d/2,z-39+d/2));

  const k = kit(house);
  roof(house, k, 0, 5, 5.9, 5.25, 2.65, 2.1, 0.16, jade);
  for (const s of [-1,1]) {
    for (const x of [1, 4.45]) k.cube(cedar, s * x, 2.5, 4, 0.2, 5, 0.3);
    k.cube(lamp, s * 2.68, 2.6, 4.05, 2.3, 1.85, 0.1);
    for (let i = -2; i <= 2; i++) k.cube(cedar, s * 2.68 + i * 0.55, 2.6, 4.15, 0.09, 1.93, 0.12);
    for (const y of [1.7,2.6,3.5]) k.cube(cedar, s * 2.68, y, 4.15, 2.34, 0.09, 0.12);
  }
  k.cube(cedar, 0, 4.74, 4.07, 9.45, 0.42, 0.5);
  k.cube(brass, 0, 3.5, 4.25, 0.78, 0.17, 0.06);
  k.cube(brass, 0, 3.5, 4.25, 0.17, 0.78, 0.06);
  k.finish();


  // Glowing healer sign
  const signMaterial = new THREE.MeshStandardMaterial({
    color: 0x8ac6a5,
    emissive: 0x347f63,
    emissiveIntensity: 1.8
  });

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.1, 0.18),
    signMaterial
  );

  sign.position.set(0, 3.5, 4.12);
  house.add(sign);

  house.position.set(-25, 0, -39);

  house.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  scene.add(house);

}

createHealerHouse();


// --------------------------------------------
// TELEPORT PARTICLES
// --------------------------------------------

function createRecoveryParticles() {
  const particleCount = 180;

  const positions = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.6 + Math.random() * 1.2;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.random() * 3.5;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(positions, 3)
  );

  recoveryParticleMaterial = new THREE.PointsMaterial({
    color: 0x80d9ff,
    size: 0.13,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  recoveryParticles = new THREE.Points(
    geometry,
    recoveryParticleMaterial
  );

  scene.add(recoveryParticles);
}

function updateRecoveryParticles(delta) {
  if (!recoveryParticles) return;

  recoveryParticles.rotation.y += delta * 2.5;

  const positions =
    recoveryParticles.geometry.attributes.position;

  for (let i = 0; i < positions.count; i++) {
    positions.array[i * 3 + 1] += delta * 1.8;

    if (positions.array[i * 3 + 1] > 4) {
      positions.array[i * 3 + 1] = 0;
    }
  }

  positions.needsUpdate = true;
}


// --------------------------------------------
// START RECOVERY
// --------------------------------------------

function startPlayerRecovery() {
  if (playerRecovering) return;

  magic.reset();
  playerRecovering = true;
  recoveryPhase = 'teleportOut';
  recoveryTimer = 0;

  // Stop player input.
  Object.keys(keys).forEach(key => {
    keys[key] = false;
  });

  dialogueOpen = false;
  dialogueBox.style.display = 'none';
  interactionPrompt.style.display = 'none';
  talkingVillager = null;

  combatHUD.style.display = 'none';

  // Stop enemy movement while recovering.
  playerHealth = 0;

  createRecoveryParticles();

  recoveryParticles.position.copy(player.position);

  showCombatMessage('YOU HAVE FALLEN...', 3);

  console.log('Player recovery sequence started.');
}


// --------------------------------------------
// COMPLETE TELEPORT
// --------------------------------------------

function teleportToHealer() {
  // Boss fight on the summit: respawn there instead of at the healer.
  if (summitActive) {
    recoveryText.textContent = 'RYU WAITS. RISE AGAIN.';
    ryuRespawn();
    updateCombatHUD();
    return;
  }
  recoveryText.textContent = 'THE HEALER HAS RESTORED YOUR VITALITY';

  // Move player in front of the healer's house.
  player.position.set(-25, 0, -27);
  resolveCollisions(player.position, PLAYER_RADIUS);

  // Face the healer.
  player.rotation.y = Math.PI;

  // Reset camera angle.
  cameraYaw = 0;
  cameraPitch = 0.08;

  // Restore vitality.
  playerHealth = playerMaxHealth;

  // Reset combat cooldowns.
  attackCooldown = 0;
  enemyAttackCooldown = 0;

  // Move enemies back to their original (validated) spawn points.
  if (!impDefeated) {
    const spot = findFreeSpot(FIRST_IMP_SPAWN.x, FIRST_IMP_SPAWN.z, 0.8);
    imp.position.set(spot.x, 0, spot.z);
  }

  mission2Enemies.forEach((enemy, index) => {
    if (enemy.defeated) return;

    const home = MISSION_IMP_SPAWNS[index];
    if (!home) return;

    const spot = findFreeSpot(home.x, home.z, enemyRadius(enemy));
    enemy.model.position.set(spot.x, 0, spot.z);
  });

  updateCombatHUD();

  // Clear stagger/effects and let the healer cleanse some corruption.
  domino.onPlayerRecovered();

  console.log('Player teleported to healer.');
}


// --------------------------------------------
// RECOVERY UPDATE
// --------------------------------------------

function updatePlayerRecovery(delta) {
  if (!playerRecovering) return;

  recoveryTimer += delta;

  if (recoveryPhase === 'teleportOut') {
    if (recoveryParticles) {
      recoveryParticles.position.copy(player.position);
      updateRecoveryParticles(delta);
    }

    if (recoveryTimer > 1.5) {
      recoveryOverlay.style.opacity = '1';
      recoveryPhase = 'fadeOut';
      recoveryTimer = 0;
    }
  }

  else if (recoveryPhase === 'fadeOut') {
    if (recoveryTimer > 1) {
      player.visible = false;

      if (recoveryParticles) {
        scene.remove(recoveryParticles);
        recoveryParticles.geometry.dispose();
        recoveryParticles.material.dispose();
        recoveryParticles = null;
      }

      teleportToHealer();

      player.visible = true;

      recoveryText.style.display = 'block';
      recoveryPhase = 'fadeIn';
      recoveryTimer = 0;

      recoveryOverlay.style.opacity = '0';
    }
  }

  else if (recoveryPhase === 'fadeIn') {
    if (recoveryTimer > 2.5) {
      recoveryText.style.display = 'none';

      playerRecovering = false;
      recoveryPhase = 'none';
      recoveryTimer = 0;

      combatMessage.style.display = 'none';

      console.log('Recovery complete. Player can continue.');
    }
  }
}


// --------------------------------------------
// AUTOMATIC DEFEAT DETECTION
// --------------------------------------------

function checkPlayerDefeat() {
  if (playerHealth <= 0 && !playerRecovering) {
    startPlayerRecovery();
  }
}

// ============================================
// END HEALER & TELEPORTATION RECOVERY
// ============================================

// ============================================
// AXIOM - TRAINING & ATTRIBUTES (PRD 6.2, FR-11)
//
// Offence  -> sword damage
// Magic    -> unlocks Spirit Bolt (R), damage + spirit pool
// Defence  -> Guard (hold Q) damage reduction
// ============================================

const attrs = { offence: 1, magic: 1, defence: 1 };
const ATTR_MAX = 5;
const TRIAL_LEVELS = 2; // levels gained per completed trial

const stats=()=>rpg.stats(attrs);
const attrBonus={boltDamage:()=>stats().bolt,maxSpirit:()=>stats().spirit};

const BOLT_COST = 30;
const BOLT_RANGE = 16;

let spiritUnlocked = false;
let spirit = 60;
let boltCooldown = 0;
let trainTime = 0;

// stage: locked -> available -> active -> report -> done
let trainStage = 'locked';
const trials = { offence: false, magic: false, defence: false };

const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function isGuarding() {
  return !!keys['KeyQ'] && !playerRecovering && !dialogueOpen && playerHealth > 0;
}

// Call with the raw incoming damage; returns what the player actually takes.
function applyGuard(raw,magical=false) {
  if(magic.defend(raw,magical))return 0;
  const previous=rpg.shield;
  const damage=rpg.incoming(raw,isGuarding(),playerHealth,attrs);
  if(previous && !rpg.shield)magic.shatter(stats().bolt);
  return damage;
}

function getLiveEnemies() {
  if(regionId)return frontier.enemies.filter(e=>!e.defeated);
  const list = [];
  if (!impDefeated) list.push(impEnemy);
  if (mission2Active) list.push(...mission2Enemies);
  return list.filter((e) => !e.defeated);
}

// ---------- HUD ----------

const attrDisplay = document.createElement('div');
attrDisplay.style.marginTop = '8px';

const spiritWrap = document.createElement('div');
spiritWrap.style.cssText =
  'display:none;width:190px;height:7px;margin-top:8px;' +
  'background:rgba(0,0,0,0.7);border:1px solid #927c5c;overflow:hidden;';

const spiritFill = document.createElement('div');
spiritFill.style.cssText =
  'width:100%;height:100%;background:#5aa9d6;transition:width 0.15s;';
spiritWrap.appendChild(spiritFill);

playerCombatHUD.append(attrDisplay, spiritWrap);

function updateAttrHUD() {
  const extra=rpg.shield?' · Ward '+rpg.shield:rpg.counter?' · Counter F':'';
  const label='SPIRIT '+Math.ceil(spirit)+' / '+attrBonus.maxSpirit()+extra;
  if(attrDisplay.textContent!==label)attrDisplay.textContent=label;
  spiritWrap.style.display = 'block';
  spiritFill.style.width =
    `${Math.max(0, spirit / attrBonus.maxSpirit() * 100)}%`;
}

updateAttrHUD();

// ---------- Training grounds + Master's house ----------
// Built in ./trainingGrounds.js (walled yard, gate, two-tier house).
// It returns the spots below, so the stations and trainer sit inside it.

const grounds = createTrainingGrounds({
  scene,
  colliders: worldColliders,
  addBoxCollider,
  addCircleCollider
});
const GROUNDS = grounds.layout;

// ---------- Training Master NPC ----------

const trainer = buildVillager(trainerDef).group;
const TRAINER_HOME_ROT = GROUNDS.trainer.rot;
trainer.position.set(GROUNDS.trainer.x, 0, GROUNDS.trainer.z);
trainer.rotation.y = TRAINER_HOME_ROT;
scene.add(trainer);
addCircleCollider(worldColliders, GROUNDS.trainer.x, GROUNDS.trainer.z, 0.7);

// ---------- Training stations ----------

// Offence: straw dummy
const dummy = new THREE.Group();
const strawMat = new THREE.MeshStandardMaterial({
  color: 0xc9b27a, roughness: 1, emissive: 0xff5533, emissiveIntensity: 0
});

const dummyPost = new THREE.Mesh(
  new THREE.CylinderGeometry(0.12, 0.14, 2.2, 6), woodMaterial
);
dummyPost.position.y = 1.1;
dummy.add(dummyPost);

const dummyTorso = new THREE.Mesh(
  new THREE.CylinderGeometry(0.4, 0.45, 1.1, 8), strawMat
);
dummyTorso.position.y = 1.5;
dummy.add(dummyTorso);

const dummyHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.28, 8, 8), strawMat
);
dummyHead.position.y = 2.35;
dummy.add(dummyHead);

const dummyBar = new THREE.Mesh(
  new THREE.BoxGeometry(1.5, 0.14, 0.14), woodMaterial
);
dummyBar.position.y = 1.8;
dummy.add(dummyBar);

dummy.position.set(GROUNDS.dummy.x, 0, GROUNDS.dummy.z);
scene.add(dummy);
addCircleCollider(worldColliders, GROUNDS.dummy.x, GROUNDS.dummy.z, 0.8);

let dummyHits = 0;
let dummyFlash = 0;

// Magic: Dragon Stone
const stone = new THREE.Group();
const stoneBase = new THREE.Mesh(
  new THREE.CylinderGeometry(1, 1.2, 0.5, 8), stoneMaterial
);
stoneBase.position.y = 0.25;
stone.add(stoneBase);

const crystalMat = new THREE.MeshStandardMaterial({
  color: 0x7fd0ff, emissive: 0x2d8fd0, emissiveIntensity: 1.6,
  roughness: 0.3, flatShading: true
});
const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), crystalMat);
crystal.position.y = 1.7;
crystal.scale.y = 1.5;
stone.add(crystal);

stone.position.set(GROUNDS.stone.x, 0, GROUNDS.stone.z);
scene.add(stone);
addCircleCollider(worldColliders, GROUNDS.stone.x, GROUNDS.stone.z, 1.2);

// Defence: Brace Post
const bracePost = new THREE.Group();
const braceBandMat = new THREE.MeshStandardMaterial({
  color: 0x8a2f2f, roughness: 1, emissive: 0xff2200, emissiveIntensity: 0
});

const braceShaft = new THREE.Mesh(
  new THREE.CylinderGeometry(0.25, 0.3, 2.6, 8), woodMaterial
);
braceShaft.position.y = 1.3;
bracePost.add(braceShaft);

const braceBand = new THREE.Mesh(
  new THREE.CylinderGeometry(0.33, 0.33, 0.35, 8), braceBandMat
);
braceBand.position.y = 1.9;
bracePost.add(braceBand);

bracePost.position.set(GROUNDS.brace.x, 0, GROUNDS.brace.z);
scene.add(bracePost);
addCircleCollider(worldColliders, GROUNDS.brace.x, GROUNDS.brace.z, 0.7);

[dummy, stone, bracePost].forEach((g) =>
  g.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  })
);

// Guard bubble around the player while Q is held.
const guardRing = new THREE.Mesh(
  new THREE.SphereGeometry(1.35, 16, 12),
  new THREE.MeshBasicMaterial({
    color: 0x7fd6ff, transparent: true, opacity: 0.22, depthWrite: false
  })
);
guardRing.position.y = 1.4;
guardRing.visible = false;
player.add(guardRing);

// ---------- Trainer dialogue ----------

const trainerDialogue = {
  locked: [
    "Come back once you have proven yourself in the forest. I do not waste training on the untested."
  ],
  available: [
    "So you are the newcomer who cleared the forest. Good. A blade alone will not carry you far on this mountain.",
    "Shenlong Peak teaches three paths. Offence, to strike true. Magic, to command the spirit within. Defence, to endure what you cannot avoid.",
    "Walk each one in my yard. Strike the dummy for your blade, kneel at the Dragon Stone for your spirit, and hold your guard at the Brace Post. Hold Q to guard.",
    "Return to me when all three are done."
  ],
  active: [
    "The yard is waiting. The dummy, the Dragon Stone, the Brace Post. Finish all three, then come back."
  ],
  report: [
    "Three paths walked. You learn quickly, faster than most who arrive from the Church.",
    "Something troubles me, though. The imps never used to gather like that. Calm for years, then suddenly driven, as if something was herding them.",
    "Go to the Chief's Hall at the back of the village, west of the main road. Ryujin will want to hear of this."
  ],
  done: [
    "Keep practising. Spirit Bolt on R, guard on Q. A warrior who stops learning is already beaten."
  ]
};

let trainerLines = [];
let trainerIndex = 0;
let trainerOnEnd = null;

function startTrainerDialogue() {
  trainerLines = trainerDialogue[trainStage];
  trainerIndex = 0;
  trainerOnEnd = null;

  if (trainStage === 'available') {
    trainerOnEnd = () => {
      trainStage = 'active';
      if (missionObjective) {
        missionObjective.textContent =
          'Training: complete the three trials in the training yard.';
      }
    };
  } else if (trainStage === 'report') {
    trainerOnEnd = finishTraining;
  }

  dialogueOpen = true;
  dialogueMode = 'trainer';

  interactionPrompt.style.display = 'none';
  dialogueBox.style.display = 'block';

  document.getElementById('dialogueName').textContent = 'TRAINING MASTER';
  document.getElementById('dialogueText').textContent = trainerLines[0];
}

function advanceTrainerDialogue() {
  trainerIndex++;

  if (trainerIndex >= trainerLines.length) {
    dialogueOpen = false;
    dialogueBox.style.display = 'none';

    const done = trainerOnEnd;
    trainerOnEnd = null;
    if (done) done();
    return;
  }

  document.getElementById('dialogueText').textContent =
    trainerLines[trainerIndex];
}

function finishTraining() {
  trainStage = 'done';
  rpg.gain(50);
  playerHealth = playerMaxHealth;
  updateCombatHUD();

  if (missionObjective) {
    missionObjective.textContent = 'Training of the Three Paths — COMPLETED';
  }

  showCombatMessage('TRAINING COMPLETE  +50 XP', 4);
}

// ---------- Trials ----------

const TRIAL_NAMES = { offence: 'OFFENCE', magic: 'MAGIC', defence: 'DEFENCE' };

function completeTrial(kind) {
  trials[kind] = true;
  attrs[kind] = Math.min(ATTR_MAX, attrs[kind] + TRIAL_LEVELS);
  rpg.gain(30);

  let msg = `${TRIAL_NAMES[kind]} PATH COMPLETE — LV ${attrs[kind]}  +30 XP`;

  if (kind === 'magic') {
    if(rpg.has('bolt'))rpg.sp++;
    rpg.known.add('bolt');
    spiritUnlocked = true;
    msg += '\nSPIRIT BOLT UNLOCKED — PRESS R';
  }

  // Spirit pool may have grown.
  if (spiritUnlocked) spirit = attrBonus.maxSpirit();

  updateCombatHUD();
  updateAttrHUD();

  if (trials.offence && trials.magic && trials.defence) {
    trainStage = 'report';
    if (missionObjective) {
      missionObjective.textContent = 'Return to the Training Master.';
    }
    msg += '\nRETURN TO THE TRAINING MASTER';
  }

  combatMessage.style.whiteSpace = 'pre-line';
  showCombatMessage(msg, 4.5);
}

// Offence: called from performAttack. Returns true if the swing hit the dummy.
function trainingStrike(forward) {
  if (trainStage !== 'active' || trials.offence) return false;

  const to = new THREE.Vector3(
    dummy.position.x - player.position.x, 0,
    dummy.position.z - player.position.z
  );
  const d = to.length();
  if (d > 4) return false;

  to.normalize();
  if (forward.dot(to) <= 0.15) return false;

  dummyHits++;
  dummyFlash = 0.25;
  showCombatMessage(`STRIKE ${Math.min(dummyHits, 5)}/5`, 0.8);

  if (dummyHits >= 5) completeTrial('offence');
  return true;
}

// Magic: stand still and channel at the Dragon Stone.
const magicTrial = { active: false, t: 0 };
const MAGIC_CHANNEL_TIME = 4;

function startMagicTrial() {
  magicTrial.active = true;
  magicTrial.t = 0;
  showCombatMessage('FOCUS... DO NOT MOVE', 1.5);
}

function cancelMagicTrial(text) {
  magicTrial.active = false;
  magicTrial.t = 0;
  if (text) showCombatMessage(text, 2);
}

// Defence: hold Q while the post glows.
const braceTrial = { active: false, phase: 'wait', t: 0, success: 0 };
const BRACE_NEEDED = 3;
const BRACE_DAMAGE = 8;

function startBraceTrial() {
  braceTrial.active = true;
  braceTrial.phase = 'wait';
  braceTrial.t = 1.5;
  braceTrial.success = 0;
  showCombatMessage('HOLD Q TO GUARD WHEN THE POST GLOWS', 2.5);
}

function cancelBraceTrial(text) {
  braceTrial.active = false;
  braceMat(0);
  if (text) showCombatMessage(text, 2);
}

function braceMat(intensity) {
  braceBandMat.emissiveIntensity = intensity;
}

function cancelActiveTrials() {
  if (magicTrial.active) cancelMagicTrial();
  if (braceTrial.active) cancelBraceTrial();
}

// ---------- Spirit Bolt (R) ----------

const boltBeams = [];

function spawnBolt(from, to) {
  const a = new THREE.Vector3(from.x, (from.y || 0) + 1.5, from.z);
  const b = new THREE.Vector3(to.x, (to.y || 0) + 1.3, to.z);
  const dir = b.clone().sub(a);
  const len = dir.length();

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.23,16,12),
    new THREE.MeshBasicMaterial({
      color: 0x8fe3ff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );

  mesh.position.copy(a);
  mesh.scale.y=3.2;
  mesh.material.color.multiplyScalar(4);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0), dir.normalize()
  );

  scene.add(mesh);
  const duration=THREE.MathUtils.clamp(len/40,0.16,0.42);
  boltBeams.push({mesh,a,b,duration,life:duration});
}

function castSpiritBolt() {
  if (
    !spiritUnlocked || boltCooldown > 0 || dialogueOpen ||
    playerRecovering || playerHealth <= 0
  ) return;

  if (spirit < BOLT_COST) {
    showCombatMessage('NOT ENOUGH SPIRIT', 1);
    return;
  }

  const forward = new THREE.Vector3(
    Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y)
  );

  // Ryu (summit boss) takes bolts too.
  if (ryuHit(forward, attrBonus.boltDamage(), BOLT_RANGE, 0.6)) {
    spirit -= BOLT_COST;
    boltCooldown = 0.9;
    spawnBolt(player.position, ryu.headPos);
    updateAttrHUD();
    return;
  }

  let target = null;
  let best = Infinity;
  const to = new THREE.Vector3();

  for (const enemy of getLiveEnemies()) {
    to.subVectors(enemy.model.position, player.position);
    to.y = 0;
    const d = to.length();

    if (d <= BOLT_RANGE && d < best) {
      to.normalize();
      if (forward.dot(to) > 0.6) { target = enemy; best = d; }
    }
  }

  if (!target) {
    showCombatMessage('NO TARGET', 0.8);
    return; // no spirit spent
  }

  spirit -= BOLT_COST;
  boltCooldown = 0.9;

  spawnBolt(player.position, target.model.position);
  if(!regionId)terrain.impact(target.model.position);
  domino.resolveHit(target, attrBonus.boltDamage()); // bolts trigger resonance too
  updateAttrHUD();
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyR' && !event.repeat) castSpiritBolt();
});

// ---------- E key (trainer + stations) ----------
// main.js's existing E handler ignores 'trainer' mode (see edit #3),
// so this listener owns all trainer / station interaction.

window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyE' || event.repeat || playerRecovering) return;

  if (dialogueOpen) {
    if (dialogueMode === 'trainer') advanceTrainerDialogue();
    return;
  }

  if (magicTrial.active || braceTrial.active) return;

  if (flatDist(player.position, trainer.position) < 3.5) {
    startTrainerDialogue();
    return;
  }

  if (trainStage !== 'active') return;

  if (!trials.magic && flatDist(player.position, stone.position) < 3.5) {
    startMagicTrial();
  } else if (
    !trials.defence && flatDist(player.position, bracePost.position) < 3.5
  ) {
    startBraceTrial();
  }
});

// ---------- Per-frame update ----------

function updateTraining(delta) {
  trainTime += delta;
  grounds.update(delta, trainTime);

  if (playerRecovering) {
    cancelActiveTrials();
    guardRing.visible = false;
    return;
  }

  // Training opens up once the forest is cleared.
  if (trainStage === 'locked' && mission2Completed) {
    trainStage = 'available';
    if (missionObjective) {
      missionObjective.textContent =
        'Speak to the Training Master at the training grounds, east of the village square.';
    }
  }

  // Trainer faces the player while talking.
  if (dialogueOpen && dialogueMode === 'trainer') {
    trainer.rotation.y = Math.atan2(
      player.position.x - trainer.position.x,
      player.position.z - trainer.position.z
    );
  } else {
    trainer.rotation.y = TRAINER_HOME_ROT;
  }

  guardRing.visible = isGuarding()||rpg.shield>0||rpg.rush>0;
  // Idle animation: floating crystal, dummy flash.
  crystal.rotation.y += delta * 0.8;
  crystal.position.y = 1.7 + Math.sin(trainTime * 1.5) * 0.12;
  crystalMat.emissiveIntensity = magicTrial.active
    ? 2.5 + Math.sin(trainTime * 12) * 1
    : 1.6;

  dummyFlash = Math.max(0, dummyFlash - delta);
  strawMat.emissiveIntensity = dummyFlash > 0 ? dummyFlash * 3 : 0;
  dummy.rotation.z = dummyFlash > 0 ? Math.sin(dummyFlash * 50) * 0.08 : 0;

  // Magic trial: channel without moving.
  if (magicTrial.active) {
    if (isMoving) {
      cancelMagicTrial('FOCUS BROKEN');
    } else if (flatDist(player.position, stone.position) > 5) {
      cancelMagicTrial('FOCUS BROKEN');
    } else {
      magicTrial.t += delta;
      const pct = Math.min(100, Math.round(magicTrial.t / MAGIC_CHANNEL_TIME * 100));
      showCombatMessage(`CHANNELLING  ${pct}%`, 0.3);

      if (magicTrial.t >= MAGIC_CHANNEL_TIME) {
        magicTrial.active = false;
        completeTrial('magic');
      }
    }
  }

  // Defence trial: telegraphed strikes.
  if (braceTrial.active) {
    if (flatDist(player.position, bracePost.position) > 6) {
      cancelBraceTrial('TRIAL ABANDONED');
    } else {
      braceTrial.t -= delta;

      if (braceTrial.phase === 'wait') {
        if (braceTrial.t <= 0) {
          braceTrial.phase = 'telegraph';
          braceTrial.t = 0.9;
          showCombatMessage('BRACE!', 0.9);
        }
      } else {
        braceMat(1 + Math.sin(trainTime * 25) * 0.8);

        if (braceTrial.t <= 0) {
          braceMat(0);

          if (isGuarding()) {
            braceTrial.success++;
            showCombatMessage(
              `GUARDED  ${braceTrial.success}/${BRACE_NEEDED}`, 1
            );
          } else {
            playerHealth = Math.max(1, playerHealth - BRACE_DAMAGE);
            updateCombatHUD();
            showCombatMessage(`-${BRACE_DAMAGE} VITALITY  (HOLD Q)`, 1);
          }

          braceTrial.phase = 'wait';
          braceTrial.t = 1.3;

          if (braceTrial.success >= BRACE_NEEDED) {
            braceTrial.active = false;
            playerHealth = playerMaxHealth;
            updateCombatHUD();
            completeTrial('defence');
          }
        }
      }
    }
  }

  // Interaction prompt (runs after updateGuideInteraction, so it wins).
  if (!dialogueOpen && !magicTrial.active && !braceTrial.active) {
    let text = null;

    if (flatDist(player.position, trainer.position) < 3.5) {
      text = trainStage === 'report' ? 'E — REPORT TRAINING' : 'E — TALK';
    } else if (trainStage === 'active') {
      if (!trials.offence &&
          flatDist(player.position, dummy.position) < 4) {
        text = `F — STRIKE THE DUMMY (${dummyHits}/5)`;
      } else if (!trials.magic &&
          flatDist(player.position, stone.position) < 3.5) {
        text = 'E — FOCUS AT THE DRAGON STONE';
      } else if (!trials.defence &&
          flatDist(player.position, bracePost.position) < 3.5) {
        text = 'E — BEGIN BRACE TRIAL';
      }
    }

    if (text) {
      interactionPrompt.textContent = text;
      interactionPrompt.style.display = 'block';
    }
  }
}


// ============================================
// AXIOM - RYUJIN & THE CHURCH CLUES (Part 3)
// FR-12: narrative clues that question the Church.
// NOTE: clue wording is placeholder canon - rewrite freely.
// ============================================

// rjStage: locked -> available -> sent -> report -> done
let rjStage = 'locked';
let storyTime = 0;

combatMessage.style.whiteSpace = 'pre-line';

// Clue positions are inside the old shrine courtyard (see buildShrine).
const CLUE_DEFS = [
  {
    id: 'founding',
    title: 'The Founding Stone',
    x: 12, z: -152,
    text: "The inscription is worn, but the carved dragon is far older than any symbol of AXIOM. One line is still legible: 'The Peak was guarded long before the Church arrived to guard it.'"
  },
  {
    id: 'collar',
    title: 'The Iron Collar',
    x: -19, z: -152,
    text: "A cracked iron collar lies in the grass, stamped with the seal of AXIOM. It is far too small for a man. The inside is scratched with claw marks."
  },
  {
    id: 'ledger',
    title: 'The Rain-Soaked Ledger',
    x: 19, z: -166,
    text: "A ledger from a broken Church cart. Columns of dates headed 'Delivered to the Peak', each followed by a count. The last column is headed 'Released'. It is never empty."
  }
];

const clues = CLUE_DEFS.map((d) => ({ ...d, found: false, group: null, marker: null }));
const cluesFound = () => clues.filter((c) => c.found).length;

// ---------- Journal (J) ----------

const journal = document.createElement('div');
journal.style.cssText =
  'position:absolute;right:30px;bottom:30px;width:340px;max-height:50%;' +
  'overflow:auto;padding:16px 18px;background:rgba(12,16,19,0.94);' +
  'border:1px solid #98784d;color:#eee3d0;font-family:Inter,sans-serif;' +
  'font-size:13px;line-height:1.6;z-index:35;display:none;';
document.getElementById('game').appendChild(journal);

const valleyEvidence=[];
const localLead=document.createElement('span');
localLead.id='localLead';
missionObjective.after(localLead);
function completedStories(){
  return [...postings.values()].map(posting=>posting.story).filter(story=>story.done);
}
function renderJournal() {
  const entries=(prologue?.quests ?? valleyEvidence).map((q,i)=>{
    const complete=q.index===q.stages.length;
    return '<div style="margin-bottom:12px"><b style="color:#e8c68b">'+
      (complete?'✓ ': (i+1)+' · ')+q.title+'</b><br>'+(complete?q.evidence:q.stages[q.index][1])+'</div>';
  }).join('');
  if (prologue) {
    journal.innerHTML='<h3>Willowmere</h3><p style="margin:8px 0 14px">'+prologue.step.task+
      '</p>'+entries+'<small>Follow the numbers on the map. Villagers return home at night and in rain. Finish before saying goodbye to Max.</small>';
    return;
  }
  let html =
    '<div style="color:#d7b77e;font-family:Georgia,serif;letter-spacing:2px;' +
    'margin-bottom:10px;">JOURNAL — CLUES ' + cluesFound() + '/' + clues.length + '</div>';

  for(const posting of postings.values()){
    const story=posting.story;
    const step=story.done?story.path.evidence:story.path?
      story.path.name+' · '+story.path.site+'. Return to '+story.keeper+' to change your plan.':'Meet '+story.keeper+'.';
    html+='<h3>'+regions[posting.id].name+'</h3><p style="margin-bottom:9px;color:#efce95">'+
      (story.done?'✓ ':'')+story.title+'<br>'+step+'</p>';
    if(!posting.quests.length)continue;
    html+=posting.quests.map(q=>'<p style="margin-bottom:9px"><b>'+q.title+'</b><br>'+
      (q.index===0?'Meet '+q.giver.name:q.index===1?q.task:q.index===2?'Report to '+q.giver.name:'✓ '+q.evidence)+'</p>').join('');
  }
  if(completedStories().some(s=>!s.reported)){
    html+='<p>Bring your findings to Ryujin in the Chief’s Hall after training.</p>';
  }
  if (entries) html+='<h3>Willowmere evidence</h3>'+entries;
  html+='<h3>Shenlong clues</h3>';
  const found = clues.filter((c) => c.found);

  if (found.length === 0) {
    html += '<div style="color:#bba47e;">Nothing yet.</div>';
  }

  found.forEach((c) => {
    html +=
      '<div style="margin-bottom:12px;"><div style="color:#e8c68b;">' +
      c.title + '</div><div>' + c.text + '</div></div>';
  });

  html += '<div style="text-align:right;color:#bba47e;font-size:11px;letter-spacing:1.5px;">J — CLOSE</div>';
  journal.innerHTML = html;
}

window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyJ' || event.repeat) return;

  if (journal.style.display === 'block') {
    journal.style.display = 'none';
  } else {
    renderJournal();
    journal.style.display = 'block';
  }
});

// ---------- Ryujin ----------

// Chief's Hall: west of the main road, at the head of the village.
// The hall is built in buildChiefHall() (Part 4, near buildShrine).
const CHIEF = { x: -30, z: -115, rot: Math.PI / 2 }; // rot: hall faces east, toward the road

const ryujin = buildVillager(chiefDef).group;
ryujin.position.set(CHIEF.x - 2, 0.4, CHIEF.z); // on the hall dais
ryujin.rotation.y = CHIEF.rot;
scene.add(ryujin);
addCircleCollider(worldColliders, CHIEF.x - 2, CHIEF.z, 1.0);

// ---------- Clue objects ----------

const clueMarkerMat = new THREE.MeshStandardMaterial({
  color: 0xffd98a, emissive: 0xd9a63c, emissiveIntensity: 1.8, flatShading: true
});
const ironMat = new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.8 });
const paperMat = new THREE.MeshStandardMaterial({ color: 0xcdbf9a, roughness: 1 });

function buildClueModel(id) {
  const g = new THREE.Group();

  if (id === 'founding') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.55), stoneMaterial);
    slab.position.y = 1.3;
    g.add(slab);
    const glyph = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.9, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xc9a24c, emissive: 0x8a6a22, emissiveIntensity: 1.2 })
    );
    glyph.position.set(0, 1.7, 0.3);
    g.add(glyph);
  } else if (id === 'collar') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.09, 6, 14), ironMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    g.add(ring);
    const seal = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.05, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xa83b35, emissive: 0x661a14, emissiveIntensity: 1 })
    );
    seal.position.set(0.45, 0.2, 0);
    g.add(seal);
    const wreck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 1.4), woodMaterial);
    wreck.position.set(-1.8, 0.3, 0.4);
    wreck.rotation.set(0.1, 0.5, 0.15);
    g.add(wreck);
  } else {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), woodMaterial);
    crate.position.y = 0.4;
    g.add(crate);
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.6), paperMat);
    book.position.set(0, 0.86, 0);
    book.rotation.y = 0.4;
    g.add(book);
  }

  g.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  return g;
}

clues.forEach((c) => {
  c.group = buildClueModel(c.id);
  c.group.position.set(c.x, 0, c.z);
  c.group.visible = false;

  c.marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), clueMarkerMat);
  c.marker.position.set(c.x, 3.4, c.z);
  c.marker.visible = false;

  scene.add(c.group, c.marker);
  addCircleCollider(worldColliders, c.x, c.z, c.id === 'founding' ? 1.0 : 0.6);
});

// ---------- Story dialogue engine ----------

let storyLines = [];
let storyIndex = 0;
let storyOnEnd = null;

function startStory(name, lines, onEnd = null) {
  storyLines = lines;
  storyIndex = 0;
  storyOnEnd = onEnd;

  dialogueOpen = true;
  dialogueMode = 'story';

  interactionPrompt.style.display = 'none';
  dialogueBox.style.display = 'block';

  document.getElementById('dialogueName').textContent = name;
  document.getElementById('dialogueText').textContent = storyLines[0];
}

function advanceStory() {
  storyIndex++;

  if (storyIndex >= storyLines.length) {
    dialogueOpen = false;
    dialogueBox.style.display = 'none';

    const done = storyOnEnd;
    storyOnEnd = null;
    if (done) done();
    return;
  }

  document.getElementById('dialogueText').textContent = storyLines[storyIndex];
}

const ryujinDialogue = {
  locked: [
    "Not yet, little one. Finish what the village has asked of you first."
  ],
  available: [
    "So. The newcomer from the Church walks into my hall.",
    "I am Ryujin, chief of Shenlong Peak. Some call me the Dragon Emperor. I prefer 'host'.",
    "You cleared my forest and walked the three paths. The village speaks well of you.",
    "Yet there is a question the Church never answers for me. Why do the imps grow bolder each season, and why do the Church's newcomers arrive in that same season?",
    "Go to the forest shrine. Look at what the Church would rather you did not see. The old stone, the clearing, the places travellers do not return from.",
    "Bring me what you find. Press J to open your journal."
  ],
  sent: [
    "The forest keeps its secrets poorly. Look again. The stone, the clearing, and whatever the Church left behind."
  ],
  report: [
    "A collar. A ledger. A stone older than the Church itself.",
    "Three small truths. Hold them loosely. A man who learns the Church has lied may soon believe everything else is true.",
    "I will not tell you what they mean. I am not certain myself.",
    "But there is one older than my title, and older than the Church. Ryu waits at the summit. When you are ready, he will answer in his own way.",
    "Rest. Train. The mountain will open when you are."
  ],
  done: [
    "The summit is patient. Be certain of yourself before you climb."
  ]
};

function startRyujinDialogue() {
  let onEnd = null;

  if (rjStage === 'available') {
    onEnd = () => {
      rjStage = 'sent';
      if (missionObjective) {
        missionObjective.textContent =
          `Search the old shrine for signs of the truth (${cluesFound()}/${clues.length}).`;
      }
      showCombatMessage('NEW: THE CHURCH\'S SHADOW', 3);
    };
  } else if (rjStage === 'report') {
    onEnd = finishRyujinReport;
  }

  const lines=[...ryujinDialogue[rjStage]];
  const reports=[];
  if(rjStage!=='locked'){
    for(const posting of postings.values()){
      for(const quest of posting.quests){
        if(quest.index===3 && !quest.reported){
          reports.push(quest);
          lines.splice(1,0,'A report from '+regions[posting.id].name+'? '+quest.evidence);
        }
      }
    }
    const witnesses=completedStories();
    reports.push(...witnesses.filter(story=>!story.reported));
    lines.splice(1,0,...witnessLines(witnesses));
  }
  startStory('RYUJIN',lines,()=>{
    for(const report of reports)report.reported=true;
    onEnd?.();
  });
}

function finishRyujinReport() {
  rjStage = 'done';
  rpg.gain(100);

  for (const k of ['offence', 'magic', 'defence']) {
    attrs[k] = Math.min(ATTR_MAX, attrs[k] + 1);
  }

  if (spiritUnlocked) spirit = attrBonus.maxSpirit();
  playerHealth = playerMaxHealth;

  updateCombatHUD();
  updateAttrHUD();

  if (missionObjective) {
    missionObjective.textContent =
      'Prepare for the summit. Ryu awaits.';
  }

  showCombatMessage('AUDIENCE COMPLETE  +100 XP\nALL PATHS +1', 4.5);
}

function examineClue(c) {
  startStory(c.title.toUpperCase(), [c.text], () => {
    c.found = true;
    rpg.gain(25);
    renderJournal();

    const n = cluesFound();

    if (n >= clues.length) {
      rjStage = 'report';
      if (missionObjective) {
        missionObjective.textContent = 'Return to Ryujin with what you found.';
      }
      showCombatMessage('CLUE DISCOVERED  (3/3)\nPRESS J — RETURN TO RYUJIN', 4);
    } else {
      if (missionObjective) {
        missionObjective.textContent =
          `Search the old shrine for signs of the truth (${n}/${clues.length}).`;
      }
      showCombatMessage(`CLUE DISCOVERED  (${n}/${clues.length})\nPRESS J`, 3.5);
    }
  });
}

function nearbyClue() {
  if (rjStage !== 'sent') return null;

  for (const c of clues) {
    if (!c.found && flatDist(player.position, c.group.position) < 3.2) return c;
  }
  return null;
}

// ---------- E key (Ryujin + clues) ----------

window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyE' || event.repeat || playerRecovering) return;

  if (dialogueOpen) return;

  if (magicTrial.active || braceTrial.active) return;

  if (flatDist(player.position, ryujin.position) < 3.8) {
    startRyujinDialogue();
    return;
  }

  const c = nearbyClue();
  if (c) examineClue(c);
});

// ---------- Per-frame update ----------

function updateStory(delta) {
  storyTime += delta;

  if (playerRecovering) return;

  // Audience opens once training is finished.
  if (rjStage === 'locked' && trainStage === 'done') {
    rjStage = 'available';
    if (missionObjective) {
      missionObjective.textContent =
        'Seek an audience with Ryujin at the Chief\'s Hall, west of the main road.';
    }
  }

  // Ryujin faces the player while talking.
  if (dialogueOpen && dialogueMode === 'story') {
    ryujin.rotation.y = Math.atan2(
      player.position.x - ryujin.position.x,
      player.position.z - ryujin.position.z
    );
  } else {
    ryujin.rotation.y = CHIEF.rot;
  }

  // Clues only appear once Ryujin has sent the player out.
  const showClues = rjStage !== 'locked' && rjStage !== 'available';

  clues.forEach((c, i) => {
    const sense=rpg.sense>0&&flatDist(player.position,c.group.position)<(rpg.has('echo')?65:32);
    c.group.visible = showClues||sense;
    c.marker.visible = (showClues||sense)&&!c.found;
    if (c.marker.visible) {
      c.marker.rotation.y += delta * 1.5;
      c.marker.position.y = 3.4 + Math.sin(storyTime * 2 + i) * 0.2;
    }
  });

  // Interaction prompt (runs after updateTraining, so it wins).
  if (!dialogueOpen && !magicTrial.active && !braceTrial.active) {
    let text = null;

    if (flatDist(player.position, ryujin.position) < 3.8) {
      text = rjStage === 'report' ? 'E — REPORT TO RYUJIN' : 'E — TALK';
    } else {
      const c = nearbyClue();
      if (c) text = 'E — EXAMINE';
    }

    if (text) {
      interactionPrompt.textContent = text;
      interactionPrompt.style.display = 'block';
    }
  }
}

// ============================================================
// AXIOM - PART 4: SHRINE, EAST FOREST, SUMMIT & RYU (FR-13/14/15)
// ============================================================

// ---------- helpers ----------

const seeded = (() => {
  let a = 20260;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();

const shrineStone = new THREE.MeshStandardMaterial({ ...stoneMaps, color: 0xa49f96 });
const shrineStoneDark = new THREE.MeshStandardMaterial({ ...stoneMaps, color: 0x726d65 });
const shrineRed = new THREE.MeshStandardMaterial({ ...timberMaps, color: 0xad3326, roughness: 0.8 });
const shrinePlaster = new THREE.MeshStandardMaterial({ ...stoneMaps, color: 0xe6d9bf });
const shrineGold = new THREE.MeshStandardMaterial({
  color: 0xd1a24a, roughness: 0.5, metalness: 0.3, emissive: 0x6a4a12, emissiveIntensity: 0.8
});

function mkBox(w, h, d, mat, x, y, z, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function mkCyl(rt, rb, h, mat, x, y, z, seg = 10, parent = scene) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz || 1e-6;
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

// ---------- instanced trees (shared by shrine + forest) ----------

const treeList = [];
const PINE_GREENS = [0x2f5a3c, 0x38663f, 0x2a4f3a, 0x41704a];
const MAPLE_COLORS = [0xa8452f, 0xc2923a, 0x7d9a45, 0xb8602f, 0x6f8f3f];

function plantTree(x, z, s, type, collide = true) {
  const palette = type === 'pine' ? PINE_GREENS : MAPLE_COLORS;
  const color = new THREE.Color(palette[Math.floor(seeded() * palette.length)]);
  color.offsetHSL(0, 0, (seeded() - 0.5) * 0.06);
  treeList.push({ x, z, s, type, rot: seeded() * Math.PI * 2, color });
  if (collide) addCircleCollider(worldColliders, x, z, 0.35 * s + 0.25);
}

function buildInstanced(list, parts) {
  if (!list.length) return;
  const o = new THREE.Object3D();

  parts.forEach((part) => {
    const mat = new THREE.MeshStandardMaterial({
      color: part.tint ? 0xffffff : part.color,
      roughness: 1,
      flatShading: true
    });
    const mesh = new THREE.InstancedMesh(part.geo, mat, list.length);

    list.forEach((t, i) => {
      o.position.set(t.x, terrain.heightAt(t.x, t.z) - 0.08, t.z);
      o.rotation.set(0, t.rot, 0);
      o.scale.setScalar(t.s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      if (part.tint) mesh.setColorAt(i, t.color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  });
}

function flushTrees() {
  buildInstanced(treeList.filter((t) => t.type === 'pine'), [
    { geo: new THREE.CylinderGeometry(0.25, 0.4, 3, 6).translate(0, 1.5, 0), color: 0x5a4030 },
    { geo: new THREE.ConeGeometry(2.3, 4.4, 7).translate(0, 4.6, 0), tint: true },
    { geo: new THREE.ConeGeometry(1.6, 3.6, 7).translate(0, 6.9, 0), tint: true }
  ]);

  buildInstanced(treeList.filter((t) => t.type === 'maple'), [
    { geo: new THREE.CylinderGeometry(0.3, 0.45, 3.6, 6).translate(0, 1.8, 0), color: 0x4e382a },
    { geo: new THREE.IcosahedronGeometry(2.8, 0).translate(0, 5.2, 0), tint: true },
    { geo: new THREE.IcosahedronGeometry(1.9, 0).translate(0.9, 6.9, 0.4), tint: true }
  ]);
}

// ============================================================
// THE SHRINE (clue area): walled courtyard, hall, stair
// ============================================================

const SHRINE = { minX: -28, maxX: 28, frontZ: -140, backZ: -176, gap: 5 };
const shrineAnim = { crystal: null, light: null, portal: null, lamps: [] };
const STAIR = { x: -19, z: -161 }; // prompt point at the foot of the summit stair

function wallSegment(x1, z1, x2, z2) {
  const t = 0.9;
  const w = Math.abs(x2 - x1) || t;
  const d = Math.abs(z2 - z1) || t;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;

  mkBox(w, 1.8, d, shrineStone, cx, 0.9, cz);
  mkBox(w + 0.3, 0.25, d + 0.3, roofMaterial, cx, 1.92, cz);
  addBoxCollider(worldColliders, cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2);
}

function stoneLantern(x, z) {
  mkCyl(0.4, 0.5, 0.5, shrineStoneDark, x, 0.25, z, 8);
  mkCyl(0.17, 0.17, 1.2, shrineStone, x, 1.1, z, 8);
  const lamp = mkBox(0.8, 0.7, 0.8, warmLightMaterial, x, 2.05, z);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.55, 4), shrineStoneDark);
  cap.position.set(x, 2.68, z);
  cap.rotation.y = Math.PI / 4;
  cap.castShadow = true;
  scene.add(cap);
  shrineAnim.lamps.push(lamp);
  addCircleCollider(worldColliders, x, z, 0.5);
}

const guardian = carveGuardian(shrineStone, shrineStoneDark, shrineGold);
function dragonStatue(x, z, rot) {
  const g = guardian.clone();
  mkBox(2.4, 0.6, 2.4, shrineStoneDark, 0, 0.3, 0, g);
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g);
  addCircleCollider(worldColliders, x, z, 1.3);
}

function shrineBanner(x, z) {
  mkCyl(0.1, 0.12, 5.5, darkWoodMaterial, x, 2.75, z, 6);
  mkBox(1.2, 2.8, 0.06, shrineRed, x + 0.7, 3.8, z);
  addCircleCollider(worldColliders, x, z, 0.3);
}

function makeShrinePlaque(text, x, y, z, parent = scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2a1d17';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#d1a24a';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = '#e8c68b';
  ctx.font = 'bold 40px Georgia';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.15),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) })
  );
  plaque.position.set(x, y, z);
  parent.add(plaque);
}

function buildShrineHall() {
  const cz = -166;

  // Platform + front step
  mkBox(17, 0.2, 13, shrineStone, 0, 0.1, cz);
  mkBox(9, 0.14, 1.4, shrineStone, 0, 0.07, -159.4);

  // Pillars (open front)
  [-6, -2, 2, 6].forEach((x) => {
    mkCyl(0.55, 0.6, 0.35, shrineStoneDark, x, 0.3, -161.5, 10);
    mkCyl(0.38, 0.42, 5.0, shrineRed, x, 2.8, -161.5, 10);
    addCircleCollider(worldColliders, x, -161.5, 0.5);
  });

  // Back + side walls
  mkBox(14, 5.2, 0.8, shrinePlaster, 0, 2.7, -170.6);
  addBoxCollider(worldColliders, -7, 7, -171, -170.2);

  for (const s of [-1, 1]) {
    mkBox(0.6, 5.2, 8.4, shrinePlaster, s * 6.9, 2.7, -166.4);
    addBoxCollider(worldColliders, s * 6.9 - 0.3, s * 6.9 + 0.3, -170.6, -162.2);
  }

  // Cross beams
  mkBox(15, 0.5, 0.6, shrineRed, 0, 5.4, -161.5);
  mkBox(15, 0.5, 0.6, shrineRed, 0, 5.4, -170.6);

  const pavilion = new THREE.Group();
  pavilion.position.z = cz;
  scene.add(pavilion);
  sanctuary(pavilion);
  makeShrinePlaque('SHENLONG SHRINE', 0, 4.4, -161.15);
  // Altar + dragon crystal
  mkBox(3.6, 1.1, 1.7, shrineStone, 0, 0.75, -168.6);
  addBoxCollider(worldColliders, -1.8, 1.8, -169.5, -167.7);

  const crystalMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.6),
    new THREE.MeshStandardMaterial({
      color: 0xffd98a, emissive: 0xd9a63c, emissiveIntensity: 1.8,
      roughness: 0.3, flatShading: true
    })
  );
  crystalMesh.scale.y = 1.5;
  crystalMesh.position.set(0, 2.5, -168.6);
  scene.add(crystalMesh);
  shrineAnim.crystal = crystalMesh;

  const altarLight = new THREE.PointLight(0xffc870, 2.2, 22);
  altarLight.position.set(0, 3, -167.5);
  scene.add(altarLight);
  shrineAnim.light = altarLight;

  shrineBanner(-8.7, -160.5);
  shrineBanner(8.7, -160.5);
}

function buildSummitStair() {
  // Six steps rising toward the back wall, ending in a glowing gate.
  for (let i = 0; i < 6; i++) {
    const h = 0.45 * (i + 1);
    mkBox(5, h, 1.1, shrineStone, STAIR.x, h / 2, -163.5 - i * 1.1);
  }
  addBoxCollider(worldColliders, STAIR.x - 2.5, STAIR.x + 2.5, -170.2, -162.9);

  for (const s of [-1, 1]) {
    mkCyl(0.3, 0.35, 5, shrineRed, STAIR.x + s * 2.2, 5.2, -170.6, 8);
  }
  mkBox(5.6, 0.45, 0.7, shrineRed, STAIR.x, 7.9, -170.6);
  mkBox(6.4, 0.25, 0.9, roofMaterial, STAIR.x, 8.25, -170.6);

  const portal = new THREE.Mesh(
    new THREE.CircleGeometry(2, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffd98a, transparent: true, opacity: 0.5,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
    })
  );
  portal.position.set(STAIR.x, 5.6, -170.3);
  scene.add(portal);
  shrineAnim.portal = portal;
}

function buildShrine() {
  const { minX, maxX, frontZ, backZ, gap } = SHRINE;

  // Courtyard floor + central paved path
  const yard = new THREE.Mesh(
    new THREE.PlaneGeometry(maxX - minX, frontZ - backZ),
    new THREE.MeshStandardMaterial({ ...terrain.maps, color: 0x938e85, roughness: 1 })
  );
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(0, 0.06, (frontZ + backZ) / 2);
  yard.receiveShadow = true;
  scene.add(yard);

  const paving = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 20),
    new THREE.MeshStandardMaterial({ ...terrain.maps, color: 0xb9b09f, roughness: 1 })
  );
  paving.rotation.x = -Math.PI / 2;
  paving.position.set(0, 0.07, -150);
  for (const surface of [yard, paving]) {
    const { uv } = surface.geometry.attributes;
    const { width, height } = surface.geometry.parameters;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * width / 5, uv.getY(i) * height / 5);
    }
  }
  paving.receiveShadow = true;
  scene.add(paving);

  // Perimeter wall (opening at the gate)
  wallSegment(minX, frontZ, -gap, frontZ);
  wallSegment(gap, frontZ, maxX, frontZ);
  wallSegment(minX, backZ, maxX, backZ);
  wallSegment(minX, frontZ, minX, backZ);
  wallSegment(maxX, frontZ, maxX, backZ);

  buildShrineHall();
  buildSummitStair();

  // Stone lanterns along the path
  [-144, -150, -156].forEach((z) => {
    stoneLantern(-4.5, z);
    stoneLantern(4.5, z);
  });

  // Incense burner
  mkCyl(0.8, 0.5, 0.9, shrineGold, 0, 0.5, -155.5, 10);
  mkCyl(0.9, 0.9, 0.12, shrineStoneDark, 0, 0.98, -155.5, 10);
  addCircleCollider(worldColliders, 0, -155.5, 0.9);

  // Dragon guardians flanking the hall
  dragonStatue(-10, -157.5, 0.3);
  dragonStatue(10, -157.5, -0.3);

  // Corner trees
  [[-24, -145], [24, -145], [-24, -172], [24, -172]].forEach(([x, z]) => {
    plantTree(x, z, 1.3, 'maple');
  });
}

// ============================================================
// THE EAST FOREST (imp fight)
// ============================================================

function nearForestPath(x, z, margin) {
  for (let i = 0; i < FOREST_PATH.length - 1; i++) {
    const [ax, az] = FOREST_PATH[i];
    const [bx, bz] = FOREST_PATH[i + 1];
    if (distToSeg(x, z, ax, az, bx, bz) < margin) return true;
  }
  return false;
}

function buildForestGate() {
  const [ax, az] = FOREST_PATH[2];
  const [bx, bz] = FOREST_PATH[3];
  const yaw = Math.atan2(bx - ax, bz - az);
  const cx = (ax + bx) / 2;
  const cz = (az + bz) / 2;
  const px = Math.cos(yaw); // perpendicular to the path
  const pz = -Math.sin(yaw);

  for (const s of [-1, 1]) {
    const x = cx + px * s * 3.4;
    const z = cz + pz * s * 3.4;
    mkCyl(0.3, 0.38, 5.2, darkWoodMaterial, x, 2.6, z, 8);
    addCircleCollider(worldColliders, x, z, 0.5);
  }

  const lintel = mkBox(9.2, 0.45, 0.5, shrineRed, cx, 5.0, cz);
  lintel.rotation.y = yaw + Math.PI / 2;
  const top = mkBox(10.2, 0.25, 0.8, roofMaterial, cx, 5.4, cz);
  top.rotation.y = yaw + Math.PI / 2;
}

function buildImpClearing() {
  const { x: cx, z: cz, clearing } = FOREST;

  // Ring of standing stones (open to the west, where the path enters).
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.5) continue;

    const x = cx + Math.cos(a) * (clearing + 0.5);
    const z = cz + Math.sin(a) * (clearing + 0.5);
    const h = 1.6 + seeded() * 1.6;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), shrineStoneDark);
    rock.scale.set(0.9 + seeded() * 0.5, h / 2, 0.9 + seeded() * 0.5);
    rock.position.set(x, h / 2 - 0.2, z);
    rock.rotation.y = seeded() * Math.PI;
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
    addCircleCollider(worldColliders, x, z, 1.1);
  }

  // Imp totems
  [[cx + 7, cz - 10], [cx - 5, cz + 11], [cx + 10, cz + 6]].forEach(([x, z]) => {
    mkCyl(0.25, 0.32, 4.2, darkWoodMaterial, x, 2.1, z, 6);
    const face = mkBox(0.9, 0.9, 0.5, impDark, x, 4.0, z);
    face.rotation.y = seeded() * Math.PI;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), impEyes);
    eye.position.set(x, 4.05, z + 0.28);
    scene.add(eye);
    addCircleCollider(worldColliders, x, z, 0.5);
  });

  // Dead campfire
  const embers = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.1, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xc2410c, emissiveIntensity: 1.4 })
  );
  embers.position.set(cx, 0.08, cz);
  scene.add(embers);
  shrineAnim.embers = embers;
  addCircleCollider(worldColliders, cx, cz, 1.4);
}

function buildForest() {
  buildForestGate();
  buildImpClearing();

  // Trees: dense ring, open clearing, open trail.
  const placed = [];
  let tries = 0;

  while (placed.length < 125 && tries < 4000) {
    tries++;
    const ang = seeded() * Math.PI * 2;
    const r = Math.sqrt(seeded());
    const x = FOREST.x + Math.cos(ang) * r * FOREST.rx;
    const z = FOREST.z + Math.sin(ang) * r * FOREST.rz;

    if (Math.hypot(x - FOREST.x, z - FOREST.z) < FOREST.clearing + 3) continue;
    if (nearForestPath(x, z, 4.2)) continue;
    if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < 3.1)) continue;

    placed.push({ x, z });
    plantTree(x, z, 0.9 + seeded() * 0.9, seeded() < 0.6 ? 'pine' : 'maple');
  }

  // Undergrowth: bushes and rocks (no collision), a few fallen logs.
  const o = new THREE.Object3D();
  const bushes = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.8, 0),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
    70
  );
  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.9, 0),
    new THREE.MeshStandardMaterial({ color: 0x77766f, roughness: 1, flatShading: true }),
    28
  );

  const scatter = (mesh, count, yScale, colorFn) => {
    let n = 0;
    let t = 0;
    while (n < count && t < 2000) {
      t++;
      const ang = seeded() * Math.PI * 2;
      const r = Math.sqrt(seeded());
      const x = FOREST.x + Math.cos(ang) * r * FOREST.rx;
      const z = FOREST.z + Math.sin(ang) * r * FOREST.rz;

      if (Math.hypot(x - FOREST.x, z - FOREST.z) < FOREST.clearing + 1) continue;
      if (nearForestPath(x, z, 3.2)) continue;

      const s = 0.6 + seeded() * 1.1;
      o.position.set(x, terrain.heightAt(x, z) + 0.23 * s, z);
      o.rotation.set(0, seeded() * Math.PI, 0);
      o.scale.set(s, s * yScale, s);
      o.updateMatrix();
      mesh.setMatrixAt(n, o.matrix);
      if (colorFn) mesh.setColorAt(n, colorFn());
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };

  scatter(bushes, 70, 0.7, () =>
    new THREE.Color(0x3f6b3a).offsetHSL((seeded() - 0.5) * 0.06, 0, (seeded() - 0.5) * 0.08)
  );
  scatter(rocks, 28, 0.7, null);

  for (let i = 0; i < 7; i++) {
    const x = FOREST.x + (seeded() - 0.5) * 70;
    const z = FOREST.z + (seeded() - 0.5) * 46;
    const inside = ((x - FOREST.x) / FOREST.rx) ** 2 + ((z - FOREST.z) / FOREST.rz) ** 2 < 0.8;

    if (!inside || Math.hypot(x - FOREST.x, z - FOREST.z) < FOREST.clearing + 2 || nearForestPath(x, z, 4)) continue;

    const log = mkCyl(0.35, 0.4, 4, woodMaterial, x, terrain.heightAt(x, z) + 0.3, z, 7);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = seeded() * Math.PI;
    addCircleCollider(worldColliders, x, z, 0.8);
  }
}

// ============================================================
// THE CHIEF'S HALL (Ryujin's residence)
// Built in local coordinates (front = +z), then rotated to face the road.
// ============================================================

function buildChiefHall() {
  const g = new THREE.Group();
  g.position.set(CHIEF.x, 0, CHIEF.z);
  g.rotation.y = CHIEF.rot;
  scene.add(g);

  // Local -> world colliders (valid for rot = PI/2: wx = x0 + lz, wz = z0 - lx).
  const lBox = (x1, x2, z1, z2) =>
    addBoxCollider(worldColliders, CHIEF.x + z1, CHIEF.x + z2, CHIEF.z - x2, CHIEF.z - x1);
  const lCircle = (x, z, r) =>
    addCircleCollider(worldColliders, CHIEF.x + z, CHIEF.z - x, r);

  // Terrace, steps, carpet
  mkBox(20, 0.2, 17, shrineStone, 0, 0.1, 0.5, g);
  mkBox(6, 0.1, 1.2, shrineStone, 0, 0.05, 9.4, g);
  mkBox(7.5, 0.06, 2.4, shrineStoneDark, 0, 0.03, 9.9, g);
  mkBox(3, 0.04, 8, shrineRed, 0, 0.22, 0.2, g);

  // Walls (open front)
  mkBox(14.6, 5, 0.7, shrinePlaster, 0, 2.7, -5.65, g);
  lBox(-7.3, 7.3, -6, -5.3);
  for (const s of [-1, 1]) {
    mkBox(0.6, 5, 9.4, shrinePlaster, s * 7, 2.7, -1.3, g);
    lBox(Math.min(s * 6.7, s * 7.3), Math.max(s * 6.7, s * 7.3), -6, 3.4);
  }

  doorway(g,0,3.9,6.3,5.3,0,9.5,14);
  for(const side of [-1,1]){
    mkBox(3.5,5,0.34,shrinePlaster,side*5.25,2.7,3.4,g);
    lBox(side*5.25-1.75,side*5.25+1.75,3.23,3.57);
  }
  // Pillars + beams
  [-7, -3.5, 3.5, 7].forEach((x) => {
    mkCyl(0.55, 0.6, 0.35, shrineStoneDark, x, 0.38, 3.4, 10, g);
    mkCyl(0.4, 0.45, 5, shrineRed, x, 2.9, 3.4, 10, g);
  });
  lCircle(-3.5, 3.4, 0.5);
  lCircle(3.5, 3.4, 0.5);
  mkBox(15.6, 0.5, 0.6, shrineRed, 0, 5.6, 3.4, g);
  mkBox(15.6, 0.5, 0.6, shrineRed, 0, 5.6, -5.8, g);
  for (const s of [-1, 1]) mkBox(0.6, 0.5, 9.6, shrineRed, s * 7, 5.6, -1.3, g);

  sanctuary(g, true);
  makeShrinePlaque('HALL OF RYUJIN', 0, 4.5, 3.75, g);

  // Interior: dais, dragon crest, tapestries, warm light
  mkCyl(2.6, 2.8, 0.2, shrineStone, 0, 0.3, -2, 28, g);
  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.07, 6, 40), shrineGold);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.set(0, 0.41, -2);
  g.add(daisRing);

  const disc = mkCyl(0.8, 0.8, 0.1, shrineGold, 0, 3.6, -5.27, 16, g);
  disc.rotation.x = Math.PI / 2;
  const crestRing = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.09, 6, 28), shrineGold);
  crestRing.position.set(0, 3.6, -5.27);
  g.add(crestRing);
  for (const s of [-1, 1]) mkBox(2.2, 3.6, 0.05, shrineRed, s * 4.6, 2.9, -5.28, g);

  const light = new THREE.PointLight(0xffc870, 1.8, 20);
  light.position.set(0, 4, -1.3);
  g.add(light);

  // Forecourt: stone lanterns + banners + dragon guardians
  const lantern = (x, z) => {
    mkCyl(0.4, 0.5, 0.5, shrineStoneDark, x, 0.45, z, 8, g);
    mkCyl(0.17, 0.17, 1.2, shrineStone, x, 1.3, z, 8, g);
    mkBox(0.8, 0.7, 0.8, warmLightMaterial, x, 2.25, z, g);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.55, 4), shrineStoneDark);
    cap.position.set(x, 2.88, z);
    cap.rotation.y = Math.PI / 4;
    cap.castShadow = true;
    g.add(cap);
    lCircle(x, z, 0.5);
  };
  lantern(-4.5, 7);
  lantern(4.5, 7);

  for (const s of [-1, 1]) {
    mkCyl(0.1, 0.12, 5.5, darkWoodMaterial, s * 8.8, 3, 5.5, 6, g);
    mkBox(1.2, 2.8, 0.06, shrineRed, s * 8.8, 4.0, 5.5, g);
    lCircle(s * 8.8, 5.5, 0.3);
  }

  dragonStatue(CHIEF.x + 7.5, CHIEF.z - 8.4, CHIEF.rot);
  dragonStatue(CHIEF.x + 7.5, CHIEF.z + 8.4, CHIEF.rot);

}

createSign(5.5, -39, 'DOJO  →');
createSign(-5.5, -39, '←  HEALER');
createSign(-6.2, -117.5, '←  RYUJIN');
createSign(6.3, -137.4, 'EAST FOREST  →');
createSign(-15.6, -158.5, '←  SUMMIT');
buildShrine();
buildForest();
buildChiefHall();
const animateRiver = buildPilgrimRoad(scene, terrain, (...bounds) => addBoxCollider(worldColliders, ...bounds));
flushTrees();
plantVillage(scene, terrain, seeded, (x, z) => addCircleCollider(worldColliders, x, z, 0.38));

function updateShrineFx(t) {
  if (shrineAnim.crystal) {
    shrineAnim.crystal.rotation.y = t * 0.8;
    shrineAnim.crystal.position.y = 2.5 + Math.sin(t * 1.5) * 0.12;
  }
  if (shrineAnim.light) shrineAnim.light.intensity = 2.2 + Math.sin(t * 7) * 0.25;
  if (shrineAnim.portal) {
    shrineAnim.portal.material.opacity = 0.4 + Math.sin(t * 2.2) * 0.15;
    shrineAnim.portal.rotation.z = t * 0.4;
  }
  if (shrineAnim.embers) shrineAnim.embers.material.emissiveIntensity = 1.2 + Math.sin(t * 9) * 0.3;
}

// ============================================================
// THE SUMMIT ARENA (above the clouds)
// ============================================================

const SUMMIT = { x: 0, z: -320, y: 60, radius: 24, clamp: 21 };
const SUMMIT_START = { x: 0, z: -306 };

const summitGroup = new THREE.Group();
summitGroup.visible = false;
scene.add(summitGroup);

(function buildSummit() {
  const rockMat = new THREE.MeshStandardMaterial({ ...stoneMaps, color: 0x999387, roughness: 1 });

  // Arena disc + rock column
  mkCyl(SUMMIT.radius, SUMMIT.radius * 0.7, 3, rockMat, SUMMIT.x, SUMMIT.y - 1.5, SUMMIT.z, 40, summitGroup);
  mkCyl(SUMMIT.radius * 0.7, SUMMIT.radius * 0.35, 80, rockMat, SUMMIT.x, SUMMIT.y - 43, SUMMIT.z, 14, summitGroup);

  // Inner dais + gold rings
  mkCyl(5.2, 5.6, 0.25, shrineStone, SUMMIT.x, SUMMIT.y + 0.12, SUMMIT.z, 28, summitGroup);

  [10, 17].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.14, 6, 64), shrineGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(SUMMIT.x, SUMMIT.y + 0.06, SUMMIT.z);
    summitGroup.add(ring);
  });

  // Broken pillars around the rim
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const h = 3 + seeded() * 5;
    mkCyl(0.9, 1.1, h, shrineStone, SUMMIT.x + Math.cos(a) * 22.8, SUMMIT.y + h / 2, SUMMIT.z + Math.sin(a) * 22.8, 8, summitGroup);
  }

  // Cloud sea
  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(300, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff1de, transparent: true, opacity: 0.93 })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(SUMMIT.x, SUMMIT.y - 14, SUMMIT.z);
  summitGroup.add(sea);

  const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
  for (let i = 0; i < 40; i++) {
    const a = seeded() * Math.PI * 2;
    const r = 32 + seeded() * 110;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), puffMat);
    puff.scale.set(7 + seeded() * 9, 2 + seeded() * 2, 7 + seeded() * 9);
    puff.position.set(SUMMIT.x + Math.cos(a) * r, SUMMIT.y - 13 + seeded() * 4, SUMMIT.z + Math.sin(a) * r);
    summitGroup.add(puff);
  }

  // Distant spires piercing the clouds
  for (let i = 0; i < 22; i++) {
    const a = seeded() * Math.PI * 2;
    const r = 48 + seeded() * 70;
    const h = 40 + seeded() * 50;
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(5 + seeded() * 6, h, 6),
      new THREE.MeshStandardMaterial({ color: 0x6a7c8a, roughness: 1, flatShading: true })
    );
    spire.position.set(SUMMIT.x + Math.cos(a) * r, SUMMIT.y - 22 + h / 2, SUMMIT.z + Math.sin(a) * r);
    summitGroup.add(spire);
  }
})();

let summitActive = false;

// ============================================================
// RYU - the dragon
// ============================================================

const RY_SEGMENTS = 32;
const ryu = {
  ...buildDragon(RY_SEGMENTS),
  headPos: new THREE.Vector3(SUMMIT.x, SUMMIT.y + 3.4, SUMMIT.z + 9),
  camTarget: new THREE.Vector3(),
  seg0: [],
  head0: new THREE.Vector3(),
  stage: 'locked',
  time: 0,
  t: 0,
  cine: false,
  hp: 360,
  maxHp: 360,
  fightActive: false,
  invuln: true,
  phase: 1,
  cd: 2,
  atkIndex: 0,
  atk: null,
  flash: 0,
  riddle: null,
  endReady: false,
  blessing: null,
  blessed: false // future parts: check this for the Dragon's Blessing
};

summitGroup.add(ryu.group);

function ryuLayoutBody(time) {
  const C = new THREE.Vector3(SUMMIT.x, SUMMIT.y + 1.5, SUMMIT.z);
  const H = ryu.headPos;

  const dir = new THREE.Vector3().subVectors(H, C);
  const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
  const mid = C.clone().lerp(H, 0.5);
  const P1 = mid.addScaledVector(perp, Math.sin(time * 0.7) * 7);
  P1.y += 15;

  ryu.segs.forEach((seg, i) => {
    const t = i / (RY_SEGMENTS - 1);
    const u = 1 - t;

    seg.position.set(
      C.x * u * u + P1.x * 2 * u * t + H.x * t * t,
      C.y * u * u + P1.y * 2 * u * t + H.y * t * t,
      C.z * u * u + P1.z * 2 * u * t + H.z * t * t
    );

    const wave = Math.sin(t * 9 - time * 2.5) * 0.7 * Math.sin(t * Math.PI);
    seg.position.addScaledVector(perp, wave);
    seg.position.y += Math.cos(t * 9 - time * 2.5) * 0.35 * Math.sin(t * Math.PI);
  });

  ryu.head.position.copy(H);
  ryu.head.rotation.y = Math.atan2(player.position.x - H.x, player.position.z - H.z);
  ryu.head.rotation.x = 0.12;
}

ryuLayoutBody(0);

// ---------- Boss HUD ----------

const bossHUD = document.createElement('div');
bossHUD.style.cssText =
  'display:none;position:absolute;top:40px;left:50%;transform:translateX(-50%);' +
  'width:440px;text-align:center;color:#f1dfbd;font-family:Inter,sans-serif;z-index:15;';
bossHUD.innerHTML =
  '<div style="font-size:14px;letter-spacing:5px;margin-bottom:8px;">RYU — THE DRAGON</div>' +
  '<div style="height:11px;background:rgba(0,0,0,0.7);border:1px solid #d1a24a;overflow:hidden;">' +
  '<div id="bossBarFill" style="width:100%;height:100%;background:#c9972f;transition:width 0.15s;"></div></div>';
document.getElementById('game').appendChild(bossHUD);

function updateBossHUD() {
  document.getElementById('bossBarFill').style.width =
    `${Math.max(0, ryu.hp / ryu.maxHp * 100)}%`;
}

// ---------- Riddle UI ----------

const riddleBox = document.createElement('div');
riddleBox.style.cssText =
  'display:none;position:absolute;bottom:30px;left:50%;transform:translateX(-50%);' +
  'width:min(700px,88%);padding:22px 26px;background:rgba(12,16,19,0.96);' +
  'border:1px solid #d1a24a;color:#eee3d0;font-family:Inter,sans-serif;z-index:31;';
document.getElementById('game').appendChild(riddleBox);

function startRiddle(n) {
  const R = RYU_RIDDLES[n - 1];

  ryu.riddle = R;
  dialogueOpen = true;
  dialogueMode = 'riddle';
  dialogueBox.style.display = 'none';
  interactionPrompt.style.display = 'none';

  riddleBox.innerHTML =
    '<div style="color:#d7b77e;font-family:Georgia,serif;font-size:18px;letter-spacing:2px;margin-bottom:12px;">RYU — RIDDLE ' + n + '</div>' +
    '<div style="font-size:15px;line-height:1.7;margin-bottom:14px;">' + R.question + '</div>' +
    R.options.map((o, i) =>
      '<div style="padding:6px 0;color:#e8c68b;">' + (i + 1) + ' — ' + o + '</div>'
    ).join('') +
    '<div style="text-align:right;color:#bba47e;font-size:11px;letter-spacing:1.5px;margin-top:10px;">PRESS 1 · 2 · 3</div>';
  riddleBox.style.display = 'block';
}

window.addEventListener('keydown', (event) => {
  if (event.repeat || dialogueMode !== 'riddle' || !ryu.riddle || !dialogueOpen) return;

  const idx = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3']
    .indexOf(event.code) % 3;
  if (['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(event.code) < 0) return;

  const R = ryu.riddle;
  if (idx >= R.options.length) return;

  ryu.riddle = null;
  riddleBox.style.display = 'none';
  dialogueOpen = false;

  const lines = idx === R.correct ? R.rightLines : R.wrongLines[idx];
  startStory('RYU', lines, R.onDone);
});

// ---------- Dialogue ----------

const RYU_INTRO = [
  "You climbed. Few do. Fewer still climb for their own reasons.",
  "I am Ryu. Before the Church, before this village, before 'Dragon Emperor' was ever a title, there was this mountain, and there was I.",
  "They taught you that I am what the Church holds back. A beast at the edge of the map.",
  "Let us see what you believe. Answer me first. Then we will see what your blade believes."
];

const RYU_RIDDLES = [
  {
    question: "I have no sword, yet I cut. I have no chain, yet I bind. The Church gives me to every child, and no child remembers receiving me. What am I?",
    options: ['A name', 'A story', 'A prayer'],
    correct: 1,
    rightLines: [
      "A story. Yes. Told so often it stops being a story and becomes the world.",
      "Remember that, the next time the Church speaks.",
      "Now draw your blade. Do not be gentle. Truth is easier to hear when you have bled for it."
    ],
    wrongLines: {
      0: [
        "A name... a fair guess. They gave you one, did they not?",
        "But a name is only the first page. It is the story written after it that binds.",
        "Draw your blade. Do not be gentle."
      ],
      2: [
        "A prayer... that is where a story ends up, once it has been repeated enough.",
        "But the story comes first. Always.",
        "Draw your blade. Do not be gentle."
      ]
    },
    onDone: () => startRyuFight()
  },
  {
    question: "The longer you refuse to look at me, the heavier I become. I am small when spoken and enormous when hidden. The Church keeps me in ledgers. What am I?",
    options: ['A secret', 'A debt', 'A sword'],
    correct: 0,
    rightLines: [
      "A secret. You are learning.",
      "Again. Show me the rest."
    ],
    wrongLines: {
      1: [
        "A debt... yes, a secret often hides one. But look beneath it.",
        "Again."
      ],
      2: [
        "A sword? Only if you wield it carelessly. The answer is quieter than that. A secret.",
        "Again."
      ]
    },
    onDone: () => resumeRyuFight()
  }
];

const RYU_MID = [
  "Good. You strike like someone who has been told what to strike.",
  "Breathe. Heal. I will wait.",
  "Tell me what you strike for."
];

const RYU_YIELD = [
  "Enough.",
  "You bled for the truth. Not to prove you were strong, but to learn what you were told.",
  "The collars were never built to protect you from us. Ask yourself who they were meant to hold. Ask what the last column of that ledger counts.",
  "I will not give you every answer. An answer handed over is only another story.",
  "But I will give you something to carry. Not a weapon. A beginning. Stand still, little flame."
];

const RYU_FAREWELL = [
  "Go down the mountain. Ask your questions quietly.",
  "And when the sky shows you my shadow again, you will know the Church is afraid."
];

// ---------- Cinematic lock + camera hook ----------

let cameraHook = null;

function cineLock(on) {
  ryu.cine = on;
  playerRecovering = on;

  if (on) {
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    interactionPrompt.style.display = 'none';
  }
}

// ---------- Attacks (all telegraphed) ----------

const ryTelegraphs = [];
const ryFx = [];

function ryDispose(mesh) {
  scene.remove(mesh);
  mesh.geometry.dispose();
  mesh.material.dispose();
}

function ryCircle(x, z, r) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.04, 32),
    new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.2, depthWrite: false })
  );
  m.position.set(x, SUMMIT.y + 0.1, z);
  scene.add(m);
  return m;
}

function ryLine(from, dir, len, width) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.04, len),
    new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.2, depthWrite: false })
  );
  m.position.set(from.x + dir.x * len / 2, SUMMIT.y + 0.1, from.z + dir.z * len / 2);
  m.rotation.y = Math.atan2(dir.x, dir.z);
  scene.add(m);
  return m;
}

function ryBurst(x, z, r) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.3, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffb040, transparent: true, opacity: 0.75,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  m.position.set(x, SUMMIT.y + 0.2, z);
  scene.add(m);
  ryFx.push({ mesh: m, life: 0.4, max: 0.4 });
}

function ryBeam(from, dir, len, width) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(width, 1.2, len),
    new THREE.MeshBasicMaterial({
      color: 0xffc860, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  m.position.set(from.x + dir.x * len / 2, SUMMIT.y + 1.4, from.z + dir.z * len / 2);
  m.rotation.y = Math.atan2(dir.x, dir.z);
  scene.add(m);
  ryFx.push({ mesh: m, life: 0.35, max: 0.35 });
}

function ryHurtPlayer(raw,magical=false) {
  const dmg = applyGuard(raw,magical);
  playerHealth = Math.max(0, playerHealth - dmg);
  updateCombatHUD();
  showCombatMessage(`${isGuarding() ? 'GUARDED ' : ''}-${dmg} VITALITY`, 0.8);
  if (playerHealth <= 0) showCombatMessage('YOU HAVE FALLEN', 5);
}

const RY_PATTERN_1 = ['slam', 'breath', 'slam', 'shockwave', 'breath'];
const RY_PATTERN_2 = ['slam3', 'breath', 'shockwave', 'slam3', 'breath', 'breath'];

function ryStartAttack(type) {
  const p = player.position;
  const a = { type, t: 0, dur: 1.3, tel: [] };

  if (type === 'slam' || type === 'slam3') {
    const spots = [{ x: p.x, z: p.z }];

    if (type === 'slam3') {
      for (let i = 0; i < 2; i++) {
        const ang = Math.random() * Math.PI * 2;
        const r = 5 + Math.random() * 4;
        spots.push({ x: p.x + Math.cos(ang) * r, z: p.z + Math.sin(ang) * r });
      }
    }

    spots.forEach((s) => {
      const d = Math.hypot(s.x - SUMMIT.x, s.z - SUMMIT.z);
      if (d > 22) {
        s.x = SUMMIT.x + (s.x - SUMMIT.x) * 22 / d;
        s.z = SUMMIT.z + (s.z - SUMMIT.z) * 22 / d;
      }
      a.tel.push(ryCircle(s.x, s.z, 3.6));
    });

    a.spots = spots;
    a.radius = 3.6;
    a.dur = type === 'slam3' ? 1.5 : 1.2;
  } else if (type === 'breath') {
    const from = { x: ryu.headPos.x, z: ryu.headPos.z };
    const dir = new THREE.Vector3(p.x - from.x, 0, p.z - from.z);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    dir.normalize();

    a.from = from;
    a.dir = dir;
    a.len = 40;
    a.dur = 1.5;
    a.tel.push(ryLine(from, dir, a.len, 2.8));
  } else {
    a.dur = 1.5;
    a.tel.push(ryCircle(SUMMIT.x, SUMMIT.z, 8));
  }

  ryu.atk = a;
  ryTelegraphs.push(...a.tel);
}

function ryResolveAttack(a) {
  a.tel.forEach((m) => {
    ryDispose(m);
    const i = ryTelegraphs.indexOf(m);
    if (i >= 0) ryTelegraphs.splice(i, 1);
  });

  const p = player.position;

  if (a.type === 'slam' || a.type === 'slam3') {
    a.spots.forEach((s) => {
      ryBurst(s.x, s.z, a.radius);
      if (Math.hypot(p.x - s.x, p.z - s.z) < a.radius) {
        ryHurtPlayer(a.type === 'slam3' ? 14 : 16);
      }
    });
  } else if (a.type === 'breath') {
    ryBeam(a.from, a.dir, a.len, 2.8);
    const d = distToSeg(
      p.x, p.z, a.from.x, a.from.z,
      a.from.x + a.dir.x * a.len, a.from.z + a.dir.z * a.len
    );
    if (d < 1.6) ryHurtPlayer(20,true);
  } else {
    ryBurst(SUMMIT.x, SUMMIT.z, 8);
    if (Math.hypot(p.x - SUMMIT.x, p.z - SUMMIT.z) < 8) ryHurtPlayer(18,true);
  }
}

function clearRyuAttacks() {
  if (ryu.atk) {
    ryu.atk.tel.forEach((m) => {
      ryDispose(m);
      const i = ryTelegraphs.indexOf(m);
      if (i >= 0) ryTelegraphs.splice(i, 1);
    });
    ryu.atk = null;
  }
}

// ---------- Hitting Ryu ----------

function ryuHit(forward, dmg, range, minDot) {
  if (!ryu.fightActive || ryu.invuln || ryu.hp <= 0) return false;

  const to = new THREE.Vector3(
    ryu.headPos.x - player.position.x, 0,
    ryu.headPos.z - player.position.z
  );
  const d = to.length();
  if (d > range) return false;

  to.normalize();
  if (forward.dot(to) <= minDot) return false;

  ryu.hp = Math.max(0, ryu.hp - dmg);
  ryu.flash = 0.2;
  updateBossHUD();

  if (ryu.stage === 'fight1' && ryu.hp <= ryu.maxHp * 0.5) beginRiddle2();
  else if (ryu.stage === 'fight2' && ryu.hp <= ryu.maxHp * 0.1) beginYield();

  return true;
}

// ---------- Encounter flow ----------

function beginAscent() {
  ryu.stage = 'ascending';
  ryu.t = 0;
  cineLock(true);
  recoveryOverlay.style.opacity = '1';
}

function arriveAtSummit() {
  summitGroup.visible = true;
  summitActive = true;

  player.position.set(SUMMIT_START.x, SUMMIT.y, SUMMIT_START.z);
  player.rotation.y = Math.PI;
  cameraYaw = 0;
  cameraPitch = 0.12;
  camera.position.set(player.position.x, SUMMIT.y + 4, player.position.z + 7);

  // Warm sunset sky above the clouds.
  scene.background.set(0xf2c99a);
  scene.fog.color.set(0xf2c99a);

  combatHUD.style.display = 'none';
  domino.resetCorruption();
  playerHealth = playerMaxHealth;
  if (spiritUnlocked) spirit = attrBonus.maxSpirit();
  updateCombatHUD();
  updateAttrHUD();

  recoveryOverlay.style.opacity = '0';
  ryu.stage = 'arrive';
  ryu.t = 0;

  if (missionObjective) missionObjective.textContent = 'Face Ryu on the summit.';
}

function startRyuFight() {
  ryu.stage = 'fight1';
  ryu.fightActive = true;
  ryu.invuln = false;
  ryu.phase = 1;
  ryu.hp = ryu.maxHp;
  ryu.cd = 2;
  ryu.atkIndex = 0;

  bossHUD.style.display = 'block';
  updateBossHUD();
  showCombatMessage('RYU — THE DRAGON', 2.5);
}

function beginRiddle2() {
  ryu.stage = 'riddle2';
  ryu.fightActive = false;
  ryu.invuln = true;
  clearRyuAttacks();

  playerHealth = playerMaxHealth;
  updateCombatHUD();

  startStory('RYU', RYU_MID, () => startRiddle(2));
}

function resumeRyuFight() {
  ryu.stage = 'fight2';
  ryu.phase = 2;
  ryu.fightActive = true;
  ryu.invuln = false;
  ryu.cd = 1.5;
  ryu.atkIndex = 0;
  showCombatMessage('RYU GROWS RESTLESS', 2);
}

function beginYield() {
  ryu.stage = 'yield';
  ryu.fightActive = false;
  ryu.invuln = true;
  clearRyuAttacks();
  bossHUD.style.display = 'none';

  startStory('RYU', RYU_YIELD, startBlessing);
}

function startBlessing() {
  ryu.stage = 'blessing';
  ryu.t = 0;
  ryu.blessed = true;

  for (const k of ['offence', 'magic', 'defence']) {
    attrs[k] = Math.min(ATTR_MAX, attrs[k] + 1);
  }
  if (spiritUnlocked) spirit = attrBonus.maxSpirit();
  playerHealth = playerMaxHealth;
  rpg.gain(200);
  updateCombatHUD();
  updateAttrHUD();

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 60, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd98a, transparent: true, opacity: 0.4,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    })
  );
  beam.position.set(player.position.x, SUMMIT.y + 30, player.position.z);
  scene.add(beam);
  ryu.blessing = beam;

  showCombatMessage("DRAGON'S BLESSING\nALL PATHS +1   +200 XP", 4);
}

function startFlight() {
  ryu.stage = 'flight';
  ryu.t = 0;
  cineLock(true);

  ryu.seg0 = ryu.segs.map((s) => s.position.clone());
  ryu.head0.copy(ryu.headPos);
  ryu.camTarget.set(player.position.x, player.position.y + 3, player.position.z);

  cameraHook = (delta) => {
    const desired = new THREE.Vector3(
      player.position.x + 2, player.position.y + 2.5, player.position.z + 8
    );
    camera.position.lerp(desired, 1 - Math.exp(-3 * delta));
    ryu.camTarget.lerp(ryu.headPos, 1 - Math.exp(-2.5 * delta));
    camera.lookAt(ryu.camTarget);
  };

  barTop.style.height = '11%';
  barBottom.style.height = '11%';
  bossHUD.style.display = 'none';
}

function ryFlightOffset(tau) {
  return new THREE.Vector3(Math.sin(tau * 2.2) * 2.5 * tau, tau * tau * 3.2, -tau * 0.5);
}

function ryuRespawn() {
  clearRyuAttacks();

  player.position.set(SUMMIT_START.x, SUMMIT.y, SUMMIT_START.z);
  player.rotation.y = Math.PI;
  cameraYaw = 0;
  cameraPitch = 0.12;

  playerHealth = playerMaxHealth;
  attackCooldown = 0;
  enemyAttackCooldown = 0;

  ryu.hp = ryu.stage === 'fight2' ? Math.round(ryu.maxHp * 0.5) : ryu.maxHp;
  ryu.cd = 2.5;
  updateBossHUD();

  domino.onPlayerRecovered();
}

// ---------- Cinematic overlays + ending ----------

const barStyle =
  'position:absolute;left:0;right:0;height:0;background:#000;z-index:120;' +
  'transition:height 1.5s ease;pointer-events:none;';
const barTop = document.createElement('div');
const barBottom = document.createElement('div');
barTop.style.cssText = barStyle + 'top:0;';
barBottom.style.cssText = barStyle + 'bottom:0;';

const whiteFlash = document.createElement('div');
whiteFlash.style.cssText =
  'position:absolute;inset:0;background:#fff4dc;opacity:0;pointer-events:none;' +
  'z-index:130;transition:opacity 1.2s ease;';

const endStyle = document.createElement('style');
endStyle.textContent = `
  @keyframes axiomFade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  #endScreen .ln { opacity: 0; animation: axiomFade 1.6s ease forwards; }
`;
document.head.appendChild(endStyle);

const endScreen = document.createElement('div');
endScreen.id = 'endScreen';
endScreen.style.cssText =
  'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:200;' +
  'display:flex;flex-direction:column;align-items:center;justify-content:center;' +
  'text-align:center;color:#e8d4a7;font-family:Georgia,serif;transition:opacity 2.5s ease;';
endScreen.innerHTML =
  '<div class="ln" style="animation-delay:1.5s;font-size:13px;letter-spacing:6px;color:#bba47e;">PART 1 — SHENLONG PEAK</div>' +
  '<div class="ln" style="animation-delay:2.8s;font-size:54px;letter-spacing:10px;margin:22px 0 34px;text-shadow:0 0 28px #d9ad63;">TO BE CONTINUED</div>' +
  '<div class="ln" style="animation-delay:4.4s;font-size:14px;letter-spacing:3px;line-height:2.1;color:#c9b58a;">What is the Church?<br>What does Ryu know?<br>What was the blessing for?<br>Where is Max?</div>' +
  '<div class="ln" style="animation-delay:7s;font-family:Inter,sans-serif;font-size:11px;letter-spacing:3px;margin-top:46px;color:#8f7d5a;">PRESS ENTER TO PLAY AGAIN</div>';

document.getElementById('game').append(barTop, barBottom, whiteFlash, endScreen);

window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && ryu.endReady) location.reload();
});

function beginEnding() {
  ryu.stage = 'ending';
  endScreen.style.opacity = '1';
  endScreen.style.pointerEvents = 'auto';
  setTimeout(() => { ryu.endReady = true; }, 7500);

  if (missionObjective) missionObjective.textContent = 'Part 1 — COMPLETED';
}

// ---------- Stair interaction ----------

window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyE' || event.repeat || playerRecovering || dialogueOpen) return;

  if (ryu.stage === 'available' && !summitActive &&
      flatDist(player.position, STAIR) < 4.5) {
    beginAscent();
  }
});

// ---------- Per-frame update ----------

function updateRyu(delta) {
  ryu.time += delta;
  const T = ryu.time;

  updateShrineFx(T);

  // Combat messages don't tick while the player is cinematically locked.
  if (ryu.cine && combatMessageTimer > 0) {
    combatMessageTimer -= delta;
    if (combatMessageTimer <= 0) combatMessage.style.display = 'none';
  }

  // The stair opens once Ryujin has given his blessing to climb.
  if (ryu.stage === 'locked' && rjStage === 'done') {
    ryu.stage = 'available';
    if (missionObjective) {
      missionObjective.textContent = 'Climb the Summit Stair in the old shrine. Ryu awaits.';
    }
    showCombatMessage('NEW: THE SUMMIT', 3);
  }

  // ----- stage machine -----
  if (ryu.stage === 'ascending') {
    ryu.t += delta;
    if (ryu.t > 1.3) arriveAtSummit();
  } else if (ryu.stage === 'arrive') {
    ryu.t += delta;
    if (ryu.t > 1.6) {
      cineLock(false);
      ryu.stage = 'intro';
      const witnesses=completedStories();
      const lines=[...RYU_INTRO];
      if(witnesses.length){
        const first=postings.get(firstSeal)?.story;
        const action=first?.done?first:witnesses[0];
        lines.splice(2,0,'I heard what you did at the '+action.path.site+'. '+action.path.evidence);
        if(witnesses.length===3)lines.splice(3,0,'A name, a binding and a passage. Now you know how the Church moves its children. Ask yourself why it fears the ones who can choose.');
      }
      startStory('RYU', lines, () => startRiddle(1));
    }
  } else if (ryu.stage === 'blessing') {
    ryu.t += delta;

    if (ryu.blessing) {
      ryu.blessing.position.set(player.position.x, SUMMIT.y + 30, player.position.z);
      ryu.blessing.scale.set(1 + Math.sin(ryu.t * 6) * 0.1, 1, 1 + Math.sin(ryu.t * 6) * 0.1);
      ryu.blessing.material.opacity = 0.4 * Math.min(1, (3.4 - ryu.t) / 1.2);
    }

    if (ryu.t > 3.4) {
      if (ryu.blessing) {
        ryDispose(ryu.blessing);
        ryu.blessing = null;
      }
      ryu.stage = 'farewell';
      startStory('RYU', RYU_FAREWELL, startFlight);
    }
  } else if (ryu.stage === 'flight') {
    ryu.t += delta;
    const t = ryu.t;

    ryu.headPos.copy(ryu.head0).add(ryFlightOffset(t));
    ryu.head.position.copy(ryu.headPos);
    ryu.head.rotation.x = -Math.min(1.25, t * 0.6);

    ryu.segs.forEach((seg, i) => {
      const tau = t - (RY_SEGMENTS - 1 - i) * 0.07;
      seg.position.copy(ryu.seg0[i]);
      if (tau > 0) seg.position.add(ryFlightOffset(tau));
    });

    if (t > 4.6 && whiteFlash.style.opacity !== '1') whiteFlash.style.opacity = '1';

    if (t > 6.5) {
      cameraHook = null;
      whiteFlash.style.opacity = '0';
      beginEnding();
    }
  }

  // ----- summit world -----
  player.position.y = summitActive ? SUMMIT.y : floorHeight(player.position.x, player.position.z, terrain);

  if (summitActive) {
    const dx = player.position.x - SUMMIT.x;
    const dz = player.position.z - SUMMIT.z;
    const d = Math.hypot(dx, dz);

    if (d > SUMMIT.clamp) {
      player.position.x = SUMMIT.x + dx / d * SUMMIT.clamp;
      player.position.z = SUMMIT.z + dz / d * SUMMIT.clamp;
    }
  }

  // Body layout (not while flying away).
  if (ryu.stage !== 'flight' && ryu.stage !== 'ending') {
    const dx = player.position.x - SUMMIT.x;
    const dz = player.position.z - SUMMIT.z;
    const d = Math.hypot(dx, dz);

    if (summitActive && d > 0.5) {
      const tx = SUMMIT.x + dx / d * 9;
      const tz = SUMMIT.z + dz / d * 9;
      const k = 1 - Math.exp(-1.6 * delta);
      ryu.headPos.x += (tx - ryu.headPos.x) * k;
      ryu.headPos.z += (tz - ryu.headPos.z) * k;
    }
    ryu.headPos.y = SUMMIT.y + 3.4 + Math.sin(T * 1.3) * 0.4;
    ryuLayoutBody(T);
  }

  // Hit flash
  ryu.flash = Math.max(0, ryu.flash - delta);
  if (summitActive) {
    const speaking = dialogueOpen && (dialogueMode === 'riddle' || dialogueMode === 'story');
    const roar = ryu.atk ? Math.min(1, ryu.atk.t / ryu.atk.dur) : 0;
    ryu.update(T, speaking ? 0.18 + 0.5 * Math.abs(Math.sin(T * 7)) : roar, ryu.flash);
  }

  // ----- attacks -----
  if (ryu.fightActive && !dialogueOpen && !playerRecovering && playerHealth > 0) {
    if (!ryu.atk) {
      ryu.cd -= delta;
      if (ryu.cd <= 0) {
        const pattern = ryu.phase === 1 ? RY_PATTERN_1 : RY_PATTERN_2;
        ryStartAttack(pattern[ryu.atkIndex++ % pattern.length]);
      }
    } else {
      const a = ryu.atk;
      a.t += delta;

      const ramp = Math.min(1, a.t / a.dur);
      a.tel.forEach((m) => {
        m.material.opacity = 0.16 + 0.26 * ramp + Math.sin(T * 20) * 0.05;
      });

      if (a.t >= a.dur) {
        ryResolveAttack(a);
        ryu.atk = null;
        ryu.cd = ryu.phase === 1 ? 2.2 : 1.5;
      }
    }
  }

  // Fade bursts / beams
  for (let i = ryFx.length - 1; i >= 0; i--) {
    const f = ryFx[i];
    f.life -= delta;
    f.mesh.material.opacity = Math.max(0, f.life / f.max) * 0.8;

    if (f.life <= 0) {
      ryDispose(f.mesh);
      ryFx.splice(i, 1);
    }
  }

  // Stair prompt
  if (ryu.stage === 'available' && !summitActive && !dialogueOpen && !playerRecovering &&
      flatDist(player.position, STAIR) < 4.5) {
    interactionPrompt.textContent = 'E — CLIMB TO THE SUMMIT';
    interactionPrompt.style.display = 'block';
  }
}

// ============================
// GAME LOOP
// ============================

const locationLabel = document.querySelector('#hud .location');
let prologue = createPrologue(scene,lighting.climate,quest=>{
  valleyEvidence.push(quest);
  rpg.gain(40);
  rpg.add('tonic');
  updateCombatHUD();
});
player.position.copy(prologue.start);
if (import.meta.env.DEV) {
  const view=new URLSearchParams(location.search).get('view');
  const valleyViews={ church:[0,-26,0], village:[98,-49,-Math.PI/2], mill:[112,-99,0],
    selection:[0,-69,0], dining:[21,-31,0], stairs:[-12,-48,Math.PI], loft:[0,-26,0,8], facade:[0,23,0],
    dyer:[131,-49,0], cottage:[91,-60,0], smithhouse:[150,2,-Math.PI/2], dorm:[-19,-25,Math.PI/2,8],
    pasture:[179,-41,0], forge:[165,13,0], orchard:[115,25,0], baker:[106,-47.6,0] };
  if (Object.hasOwn(valleyViews,view)) {
    const [x,z,yaw,y=0]=valleyViews[view];
    player.position.set(x,y,prologue.origin+z);
    cameraYaw=yaw;
    player.rotation.y=Math.PI+yaw;
  }
}
playerCombatHUD.style.display = 'none';
const spiritHUD = document.getElementById('dominoHUD');
spiritHUD.style.display = 'none';
missionObjective.textContent = prologue.step.task;
locationLabel.textContent = 'AXIOM ORPHANAGE';

const magic=createMagic(scene,player,rpg,getLiveEnemies,ryu,dealDominoDamage,ryuHit);
const postings=new Map();
let firstSeal=0;
let mountainTask='Speak to the guide at the first market stalls.';
const fitted=()=>!!rpg.bag[regions[regionId].weapon];
const danger=()=>getLiveEnemies().some(e=>flatDist(e.model.position,player.position)<13);
function profileState(){
  const a=stats();
  const blocked=prologue?'Choose your village at the church altar first.':summitActive?'Finish the summit encounter first.':
    !fitted()?'Visit '+regions[regionId].smith+' at the forge to open the roads.':
    danger()||attackCooldown>0?'Leave combat before travelling.':
    magicTrial.active||braceTrial.active?'Finish the trial before travelling.':'';
  return {hp:playerHealth,maxHp:a.hp,mp:spirit,maxMp:a.spirit,stats:a,
    allowed:gameStarted&&!dialogueOpen&&!playerRecovering&&!prologue?.mapOpen&&journal.style.display!=='block',
    corruption:domino.getStatus().corruption,region:prologue?'AXIOM':regions[regionId].name,
    current:regionId,firstSeal,visits:regions.map((_,i)=>postings.get(i)?.story),blockTravel:blocked,
    restore(h,m){playerHealth=Math.min(a.hp,playerHealth+h);spirit=Math.min(a.spirit,spirit+m);}
  };
}
function syncProfile(){
  const a=stats();
  playerHealth=Math.min(a.hp,playerHealth+Math.max(0,a.hp-playerMaxHealth));
  playerMaxHealth=a.hp;
  movementSpeed=a.speed;
  spirit=Math.min(a.spirit,spirit);
  spiritUnlocked=rpg.has('bolt');
  updateCombatHUD();
  updateAttrHUD();
}
function travel(id,ceremony=false){
  if(ceremony){
    firstSeal=id;
    prologue.choose(id);
    missionObjective.textContent=prologue.step.task;
    return;
  }
  if(frontier && regionId===0 && fitted())mountainTask=missionObjective.textContent;
  magic.reset();
  frontier?.setVisible(false);
  regionId=id;
  document.getElementById('enemyName').textContent='FOREST IMP';
  if(!postings.has(id))postings.set(id,buildRegion(scene,id,id===firstSeal));
  frontier=postings.get(id);
  frontier.setVisible(true);
  if(id)player.position.set(0,0,frontier.offset+23);
  else player.position.set(0,floorHeight(0,52,terrain),52);
  cameraYaw=0;
  cameraPitch=0.08;
  player.rotation.y=Math.PI;
  combatHUD.style.display='none';
  interactionPrompt.style.display='none';
  journal.style.display='none';
  sequence=null;
  rpg.rush=0;
  localLead.textContent='';
  missionObjective.textContent=frontier.objective(rpg,false)?.task??(id?'Open Roads with K and travel to Shenlong Peak.':mountainTask);
  locationLabel.textContent=regions[id].name.toUpperCase();
  updateCamera(1);
}
folio=createFolio(rpg,profileState,syncProfile,travel);
function enterPass(){
  if(valleyEvidence.length)ryujinDialogue.available.splice(3,0,'You brought evidence from Willowmere. Let me see it.',
    ...valleyEvidence.map(q=>q.evidence),'Keep the originals. We need to find out what reached the shrine.');
  prologue?.remove();
  prologue=null;
  playerCombatHUD.style.display='';
  spiritHUD.style.display='';
  travel(firstSeal);
  if(import.meta.env.DEV){
    const view=new URLSearchParams(location.search).get('view');
    const places={pass:[0,52],shrine:[-7.2,-150.4,-0.42],dojo:[48.45,-34.5,-0.14],hall:[-12,-115,Math.PI/2],market:[0,4],smith:[13,6],ember:[0,22,0,1],tide:[0,22,0,2]};
    if(Object.hasOwn(places,view)){
      const [x,z,yaw=0,id=0]=places[view];
      if(id)travel(id);
      player.position.set(x,id?0:floorHeight(x,z,terrain),frontier.offset+z);
      cameraYaw=yaw;
      player.rotation.y=Math.PI+yaw;
      updateCamera(1);
    }
  }
}
function finishVisit(q){
  if(q){
    folio.notify(q.title+' · Evidence recorded in J');
  }else{
    playerHealth=playerMaxHealth;
    spirit=stats().spirit;
    if(!regionId&&!missionActive&&!missionCompleted)missionObjective.textContent=mountainTask;
  }
  syncProfile();
}
function updatePosting(dt,time){
  const pos=player.position;
  for(const a of frontier.actors){
    const dx=pos.x-a.x,dz=pos.z-frontier.offset-a.z,d=Math.hypot(dx,dz);
    if(d<0.9){
      pos.x=a.x+0.9*dx/(d||1);
      pos.z=frontier.offset+a.z+(d?0.9*dz/d:0.9);
    }
  }
  const hit=raw=>{
    const dmg=applyGuard(raw);
    playerHealth=Math.max(0,playerHealth-dmg);
    showCombatMessage('-'+dmg+' VITALITY',0.7);
    updateCombatHUD();
  };
  frontier.update(pos,rpg,dt,time,domino,hit,dialogueOpen);
  const nearby=frontier.nearby(pos);
  if(!dialogueOpen&&nearby){
    interactionPrompt.textContent='E  —  '+(nearby.name??nearby.title);
    interactionPrompt.style.display='block';
  }else if(regionId)interactionPrompt.style.display='none';
  const story=frontier.story;
  let lead='';
  if(fitted() && !story.done && !dialogueOpen){
    const goal=story.goal;
    if(goal){
      const dx=goal.x-pos.x,dz=goal.z+frontier.offset-pos.z;
      const angle=Math.atan2(dx,-dz)+cameraYaw;
      const arrow='↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8];
      lead=arrow+' '+goal.task+' · '+Math.round(Math.hypot(dx,dz))+' m · G to switch';
    }else lead='G · Track '+story.title;
  }
  if(localLead.textContent!==lead)localLead.textContent=lead;
  if(!fitted()||regionId){
    const goal=frontier.objective(rpg,false);
    const task=goal?goal.task+'  ·  '+Math.round(Math.hypot(pos.x-goal.x,pos.z-frontier.offset-goal.z))+' m':'K · Roads — Continue at Shenlong Peak.';
    if(missionObjective.textContent!==task)missionObjective.textContent=task;
  }
  for(const site of story.paths){
    if(Math.abs(pos.x-site.x)<5.5 && Math.abs(pos.z-frontier.offset-site.z)<4.5){
      locationLabel.textContent=site.site.toUpperCase();
      break;
    }
  }
  if(frontier.inside(pos))locationLabel.textContent=regions[regionId].smith.toUpperCase()+'’S FORGE';
  if(regionId){
    if(playerHealth<=0){
      playerHealth=playerMaxHealth;
      magic.reset();
      domino.onPlayerRecovered();
      pos.set(0,0,frontier.offset+18);
      rpg.iframes=2;
      sequence=null;
      showCombatMessage('THE WATCH CARRIED YOU HOME',2);
      updateCombatHUD();
    }
    const closest=getLiveEnemies().sort((a,b)=>flatDist(a.model.position,pos)-flatDist(b.model.position,pos))[0];
    if(closest && flatDist(closest.model.position,pos)<16){
      combatHUD.style.display='block';
      document.getElementById('enemyName').textContent=closest.name;
      document.getElementById('enemyHealthFill').style.width=100*closest.health/closest.maxHealth+'%';
    }else combatHUD.style.display='none';
  }
}
const trace=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.4,6,12),new THREE.MeshBasicMaterial({
  transparent:true,opacity:0.57,color:0x74efff,depthWrite:false,depthTest:false}));
scene.add(trace);
trace.visible=false;
function updateSkills(dt){
  for(let i=boltBeams.length-1;i>=0;i--){
    const b=boltBeams[i];
    b.life-=dt;
    b.mesh.position.lerpVectors(b.a,b.b,Math.min(1,1-b.life/b.duration));
    b.mesh.material.opacity=Math.min(1,Math.max(0,b.life*20));
    if(b.life<=0){
      scene.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.mesh.material.dispose();
      boltBeams.splice(i,1);
    }
  }
  rpg.tick(dt);
  if(!dialogueOpen && !playerRecovering)magic.update(dt,stats().bolt);
  attackCooldown=Math.max(0,attackCooldown-dt);
  boltCooldown=Math.max(0,boltCooldown-dt);
  const a=stats();
  spirit=Math.min(a.spirit,spirit+dt*a.regen);
  const label='STAMINA '+Math.ceil(rpg.stamina)+' / '+a.stamina;
  if(staminaLabel.textContent!==label)staminaLabel.textContent=label;
  staminaBar.style.setProperty('--fill',Math.round(100*rpg.stamina/a.stamina)+'%');
  guardRing.visible=isGuarding()||rpg.shield>0||rpg.rush>0;
  swing(dt);
  updateAttrHUD();
  trace.visible=false;
  if(!rpg.sense)return;
  const goals=regionId?frontier.quests.filter(q=>q.index<2).map(q=>new THREE.Vector3(q.x,0,q.z+frontier.offset)):
    clues.filter(c=>!c.found).map(c=>c.group.position);
  const next=goals.sort((u,v)=>flatDist(player.position,u)-flatDist(player.position,v))[0];
  if(next && flatDist(player.position,next)<(rpg.has('echo')?65:32)){
    trace.visible=true;
    trace.position.copy(next);
    trace.position.y+=3;
  }
}
function updateOutpost(dt,time,startX,startZ){
  const pos=player.position;
  pos.x=THREE.MathUtils.clamp(pos.x,-42,42);
  pos.y=0;
  pos.z=frontier.offset+THREE.MathUtils.clamp(pos.z-frontier.offset,-41,39);
  resolveCollisions(pos,PLAYER_RADIUS,[frontier.colliders]);
  domino.update(dt);
  if(combatMessageTimer>0 && (combatMessageTimer-=dt)<=0)combatMessage.style.display='none';
  const z=pos.z-frontier.offset;
  locationLabel.textContent=(regions[regionId].name+(z<-23?' · North gate':Math.abs(pos.x)>24?' · Outer ward':' · Square')).toUpperCase();
  updatePosting(dt,time);
  rpg.discover(locationLabel.textContent);
  for(const e of getLiveEnemies())resolveCollisions(e.model.position,0.61,[frontier.colliders]);
  updateLocomotion(dt,Math.hypot(pos.x-startX,pos.z-startZ));
  updateCamera(dt);
  lighting.render(pos);
}

// Own the opening's input until the handoff, so a single E cannot also fire a
// village interaction. Keep movement keyup and camera drag on their usual path.
window.addEventListener('keydown', event => {
  if (!gameStarted) {
    if (!['Enter','KeyP'].includes(event.code)) event.stopImmediatePropagation();
    return;
  }
  const code=event.code;
  if(folio.active){
    event.stopImmediatePropagation();
    if(!event.repeat)folio.key(code);
    return;
  }
  if(code==='KeyO' && !event.repeat && !dialogueOpen && !prologue?.mapOpen && journal.style.display!=='block')toggleDoor();
  if(['KeyK','KeyI','Escape'].includes(code)&&profileState().allowed){
    event.stopImmediatePropagation();
    if(!event.repeat)folio.open(code==='KeyI'?2:0);
    return;
  }
  if(!prologue){
    if(journal.style.display==='block'){
      if(code==='KeyJ')return;
      event.stopImmediatePropagation();
      if(code==='Escape')journal.style.display='none';
      return;
    }
    if(dialogueOpen||playerRecovering){
      // Consume the last line too, before any world interaction can reopen it.
      if(code==='KeyE' && dialogueOpen && dialogueMode==='story'){
        event.stopImmediatePropagation();
        if(!event.repeat && !playerRecovering)advanceStory();
        return;
      }
      if(code==='KeyJ')event.stopImmediatePropagation();
      return;
    }
    if(code==='KeyG'&&!event.repeat&&!summitActive&&fitted()&&!frontier.story.done){
      frontier.story.tracking=!frontier.story.tracking;
      return;
    }
    if(code==='KeyE'&&!event.repeat&&!summitActive){
      const entry=frontier.nearby(player.position);
      if(entry||!fitted()){
        event.stopImmediatePropagation();
        if(entry && (entry===frontier.smith || fitted()))frontier.interact(entry,rpg,startStory,finishVisit,folio.decide);
        else folio.notify('Visit '+regions[regionId].smith+' in the forge first.');
        return;
      }
    }
    if(!event.repeat)technique(code);
    return;
  }
  if (event.code==='KeyJ' && !dialogueOpen && !prologue.mapOpen) return;
  if (journal.style.display==='block') {
    if (event.code==='Escape') journal.style.display='none';
    event.stopImmediatePropagation();
    return;
  }
  if (['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(event.code)) return;
  event.stopImmediatePropagation();
  if (event.repeat) return;
  if (event.code==='KeyT' && !dialogueOpen && !prologue.mapOpen) lighting.climate.wait();
  if ((event.code==='KeyM' || (event.code==='Escape' && prologue.mapOpen)) && !dialogueOpen) prologue.toggleMap();
  if (event.code !== 'KeyE') return;
  if (dialogueOpen) {
    advanceStory();
  } else {
    prologue.converse(player.position,startStory,next=>{
      if (next) {
        missionObjective.textContent=next.task;
        if(prologue.selecting)folio.open(3,true);
      }
      else enterPass();
    });
  }
}, true);

function updateOpening(delta, time, startX, startZ) {
  resolveCollisions(player.position, PLAYER_RADIUS, [prologue.colliders(player.position)]);
  const paused=!gameStarted || journal.style.display==='block' || prologue.mapOpen;
  prologue.update(player.position,paused?0:delta,time,cameraYaw,storyIndex);
  const district=prologue.district(player.position);
  if(gameStarted && !district.includes('COTTAGE'))rpg.discover(district);
  if (locationLabel.textContent !== district) locationLabel.textContent = district;
  const near = !dialogueOpen && !prologue.mapOpen && journal.style.display!=='block' && prologue.nearby(player.position);
  if (near) {
    const prompt='E  —  '+near.name;
    if (interactionPrompt.textContent!==prompt) interactionPrompt.textContent=prompt;
  }
  interactionPrompt.style.display = near ? 'block' : 'none';
  const travel = Math.hypot(player.position.x - startX, player.position.z - startZ);
  updateLocomotion?.(delta, isMoving ? travel : 0);
  updateCamera(delta);
  lighting.render(player.position);
}

function updateLocation() {
  const { x,z } = player.position;
  let district = 'SHENLONG PEAK';
  if (summitActive) district = 'THE SUMMIT';
  else if (z > 12) district = 'SHENLONG PASS';
  else if (x > 39 && x < 62 && z < -24 && z > -56) district = 'SHENLONG DOJO';
  else if (Math.abs(x) < 29 && z < -140) district = 'SHENLONG SHRINE';
  else if (x > 36 && z < -120) district = 'EAST FOREST';
  else if (x < -17 && Math.abs(z + 115) < 12) district = 'HALL OF RYUJIN';
  else if (Math.abs(x) < 22 && z < -13 && z > -51) district = 'LANTERN MARKET';
  if (locationLabel.textContent !== district) locationLabel.textContent = district;
  if (z < 12 && missionObjective.textContent === 'Cross the bridge and find the village guide.') {
    missionObjective.textContent = 'Speak to the guide at the first market stalls.';
  }
}

const clock = new THREE.Timer();
clock.connect(document);

let indoors=false;
function animate() {
  requestAnimationFrame(animate);

  clock.update();
  const delta = Math.min(clock.getDelta(), 0.05);
  folio.opener.hidden=!gameStarted||dialogueOpen||playerRecovering||!!prologue?.mapOpen;
  if(folio.active || (!prologue && journal.style.display==='block'))return;
  const reading=prologue && (prologue.mapOpen || journal.style.display==='block');
  lighting.climate.update(gameStarted && !dialogueOpen && !reading ? delta : 0,
    player.position,prologue?.sheltered ?? indoors,summitActive,gameStarted);
  if(!prologue)updateSkills(delta);
  const startX = player.position.x, startZ = player.position.z;
  const hasControl=gameStarted && !playerRecovering && !reading && !dialogueOpen && !cameraHook;
  if(hasControl){
    cameraYaw += (Number(!!keys.KeyA)-Number(!!keys.KeyD))*delta*2.2;
    const tilt=Number(!!keys.KeyS)-Number(!!keys.KeyW);
    cameraPitch=THREE.MathUtils.clamp(cameraPitch+tilt*delta,-0.2,0.55);
  }

  const forward = new THREE.Vector3(
    -Math.sin(cameraYaw),
    0,
    -Math.cos(cameraYaw)
  );

  const right = new THREE.Vector3(
    Math.cos(cameraYaw),
    0,
    -Math.sin(cameraYaw)
  );

  const moveDirection = new THREE.Vector3();

  if (hasControl) {
    if (keys.ArrowUp) moveDirection.add(forward);
    if (keys.ArrowDown) moveDirection.sub(forward);
    if (keys.ArrowRight) moveDirection.add(right);
    if (keys.ArrowLeft) moveDirection.sub(right);
  }

  isMoving = moveDirection.lengthSq() > 0;

  if(rpg.rush>0&&!prologue&&!dialogueOpen&&!playerRecovering){
    isMoving=true;
    player.position.addScaledVector(dashDirection,Math.min(delta*18,0.9));
  }else if (isMoving) {
    moveDirection.normalize();

    const speed = keys.ShiftLeft || keys.ShiftRight ? 1.85 : movementSpeed;
    player.position.addScaledVector(moveDirection, speed * (isGuarding() ? 0.5 : 1) * delta);

    player.rotation.y = Math.atan2(
      moveDirection.x,
      moveDirection.z
    );
  }

  indoors=updateDoors(player.position,delta,gameStarted && !reading && !dialogueOpen && !playerRecovering,startX,startZ);
  if (prologue) {
    updateOpening(delta, clock.getElapsed(), startX, startZ);
    return;
  }
  if(regionId){
    updateOutpost(delta,clock.getElapsed(),startX,startZ);
    return;
  }
  if (!summitActive) {
    player.position.x = THREE.MathUtils.clamp(player.position.x, -95, 131);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -190, 58);
  }
  updateLocation();
  if(!summitActive)resolveCollisions(player.position,PLAYER_RADIUS,[frontier.colliders]);
  resolveCollisions(player.position, PLAYER_RADIUS);
  resolveAgainstVillagers(player.position, PLAYER_RADIUS);

  checkPlayerDefeat();

  if (!playerRecovering) {
    updateGuideInteraction();
    updateCombat(delta);
    updateMissionEnemies(delta);

    // Prevent movement while the player is recovering.
    if (playerRecovering) {
      isMoving = false;
    }
  }

  updatePlayerRecovery(delta);
  domino.update(delta);
  updateTraining(delta);
  updateStory(delta);
  updateRyu(delta);
  const elapsed = clock.getElapsed();
  if(summitActive)localLead.textContent='';
  if(!summitActive){
    updatePosting(delta,elapsed);
    rpg.discover(locationLabel.textContent);
  }
  animateRiver(elapsed);
  updateVillagers(delta, elapsed);
  poseActor(guide, elapsed, delta);
  poseActor(trainer, elapsed + 0.7, delta);
  poseActor(ryujin, elapsed + 1.9, delta);
  poseActor(healer, elapsed + 2.6, delta);
  animateFace(guide, elapsed, dialogueOpen && ['intro', 'report', 'mission2', 'mission2report'].includes(dialogueMode));
  animateFace(trainer, elapsed, dialogueOpen && dialogueMode === 'trainer');
  animateFace(ryujin, elapsed, dialogueOpen && dialogueMode === 'story' && !summitActive &&
    document.getElementById('dialogueName').textContent === 'RYUJIN');
  animateFace(healer, elapsed, false);
  const travel = Math.hypot(player.position.x - startX, player.position.z - startZ);
  updateLocomotion?.(delta, isMoving ? Math.min(travel, movementSpeed * delta) : 0);

  // Chain-reaction knockback must not push imps through walls.
  [impEnemy, ...mission2Enemies].forEach((enemy) => {
    if (!enemy.defeated) {
      resolveCollisions(enemy.model.position, enemyRadius(enemy));
      const pos = enemy.model.position;
      pos.y = terrain.heightAt(pos.x, pos.z);
      const cooldown = enemy === impEnemy ? enemyAttackCooldown : enemy.attackCooldown;
      const travel = enemy.lastPosition ? Math.min(enemy.lastPosition.distanceTo(pos), 3 * delta) : 0;
      enemy.lastPosition ??= new THREE.Vector3();
      enemy.lastPosition.copy(pos);
      poseActor(enemy.model, elapsed, delta, travel);
      animateImp(enemy.model, elapsed, THREE.MathUtils.smoothstep(cooldown, 1.14, 1.4));
    }
  });

  updateCamera(delta);

  lighting.render(player.position);
}

updateCamera(1);
animate();

// ============================
// RESIZE
// ============================

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  lighting.resize();
});

// ============================
// DEBUG: press C to show/hide collider outlines
// (delete this block once the colliders look right)
// ============================

let colliderDebug = null;

window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyC' || event.repeat) return;

  if (colliderDebug) {
    scene.remove(colliderDebug);
    colliderDebug = null;
    return;
  }

  colliderDebug = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xff3355, wireframe: true });

  for (const c of [...worldColliders, ...villageColliders]) {
    const mesh = c.r !== undefined
      ? new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r, 3, 16), mat)
      : new THREE.Mesh(
          new THREE.BoxGeometry(c.maxX - c.minX, 3, c.maxZ - c.minZ), mat
        );

    mesh.position.set(
      c.r !== undefined ? c.x : (c.minX + c.maxX) / 2,
      1.5,
      c.r !== undefined ? c.z : (c.minZ + c.maxZ) / 2
    );
    colliderDebug.add(mesh);
  }

  scene.add(colliderDebug);
});
