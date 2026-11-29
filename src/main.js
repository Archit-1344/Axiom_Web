import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';
import { createDominoProtocol } from './domino.js';

// ============================
// AXIOM - SHENLONG PEAK
// ============================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb9c8);
scene.fog = new THREE.Fog(0x9bb9c8, 60, 260);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  400
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

document.getElementById('game').appendChild(renderer.domElement);

// ============================
// LIGHTING
// ============================

const ambient = new THREE.HemisphereLight(0xcfe7ff, 0x35402d, 2.2);
scene.add(ambient);

const sunlight = new THREE.DirectionalLight(0xffe2b5, 3);
sunlight.position.set(-25, 35, 20);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);
scene.add(sunlight);

// ============================
// TERRAIN
// ============================

const groundGeometry = new THREE.PlaneGeometry(360, 360, 100, 100);
groundGeometry.rotateX(-Math.PI / 2);

const groundMaterial = new THREE.MeshStandardMaterial({
  color: 0x657b57,
  roughness: 1
});

const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.receiveShadow = true;
scene.add(ground);

// Main village road
const path = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 180),
  new THREE.MeshStandardMaterial({
    color: 0x9b8767,
    roughness: 1
  })
);

path.rotation.x = -Math.PI / 2;
path.position.set(0, 0.03, -70);
scene.add(path);

// ============================
// MOUNTAIN SCENERY
// ============================

function s(x, z, height, width, color) {
  const geometry = new THREE.ConeGeometry(width, height, 7, 3);
  const material = new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 1
  });

  const mountain = new THREE.Mesh(geometry, material);
  mountain.position.set(x, height / 2 - 2, z);
  mountain.rotation.y = Math.random() * Math.PI;
  mountain.castShadow = true;
  scene.add(mountain);
}

function createMountain(x, z, height, width, color) {
  const geometry = new THREE.ConeGeometry(width, height, 7, 3);

  const material = new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 1
  });

  const mountain = new THREE.Mesh(geometry, material);

  mountain.position.set(x, height / 2 - 2, z);
  mountain.rotation.y = Math.random() * Math.PI;
  mountain.castShadow = true;
  mountain.receiveShadow = true;

  scene.add(mountain);
}


createMountain(-110, -55, 55, 27, 0x596b79);
createMountain(110, -60, 65, 30, 0x657987);
createMountain(-125, -100, 45, 24, 0x788b96);
createMountain(125, -105, 50, 25, 0x526575);
createMountain(0, -190, 85, 40, 0x43566a);
createMountain(-75, -180, 65, 32, 0x667c8b);
createMountain(75, -180, 75, 35, 0x536b7d);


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
  color: 0xffb45c,
  emissive: 0xff8a24,
  emissiveIntensity: 2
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
  board.position.y = 1.8;
  sign.add(board);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;

  const context = canvas.getContext('2d');
  context.fillStyle = '#e2c99c';
  context.font = 'bold 42px Georgia';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(label.toUpperCase(), 256, 64);

  const texture = new THREE.CanvasTexture(canvas);

  const lettering = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 0.72),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true
    })
  );

  lettering.position.set(0, 1.8, 0.105);
  sign.add(lettering);

  sign.position.set(x, 0, z);
  village.add(sign);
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

const guide = new THREE.Group();
scene.add(guide);

const guideRobe = new THREE.MeshStandardMaterial({
  color: 0x344b48,
  roughness: 1
});

const guideCloth = new THREE.MeshStandardMaterial({
  color: 0xb18b59,
  roughness: 1
});

const guideSkin = new THREE.MeshStandardMaterial({
  color: 0xc99570,
  roughness: 1
});

const guideHair = new THREE.MeshStandardMaterial({
  color: 0x292522,
  roughness: 1
});

const guideBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.42, 0.58, 1.6, 7),
  guideRobe
);
guideBody.position.y = 1.45;
guide.add(guideBody);

const guideHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.38, 8, 8),
  guideSkin
);
guideHead.position.y = 2.55;
guide.add(guideHead);

const guideHairMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.4, 8, 6),
  guideHair
);
guideHairMesh.scale.set(1, 0.55, 1);
guideHairMesh.position.y = 2.78;
guide.add(guideHairMesh);

const guideBelt = new THREE.Mesh(
  new THREE.TorusGeometry(0.43, 0.09, 5, 8),
  guideCloth
);
guideBelt.rotation.x = Math.PI / 2;
guideBelt.position.y = 1.15;
guide.add(guideBelt);

for (const side of [-1, 1]) {
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.16, 1.15, 6),
    guideRobe
  );

  arm.position.set(side * 0.52, 1.55, 0);
  arm.rotation.z = side * -0.18;
  guide.add(arm);
}

for (const side of [-1, 1]) {
  const leg = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.75, 0.3),
    darkWoodMaterial
  );

  leg.position.set(side * 0.2, 0.38, 0);
  guide.add(leg);
}

guide.position.set(0, 0, -16);

guide.traverse((object) => {
  if (object.isMesh) {
    object.castShadow = true;
    object.receiveShadow = true;
  }
});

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

    if (missionObjective) {
      missionObjective.textContent = 'A New Beginning — COMPLETED';
    }

    return;
  }

  document.getElementById('dialogueText').textContent =
    reportDialogue[reportIndex];
}


const forestMissionDialogue = [
  "There is something troubling the forest beyond the shrine.",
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

    playerXP += 100;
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
scene.add(player);

let character = null;
let mixer = null;
let walkAction = null;
let drawAction = null;

const loader = new GLTFLoader();

loader.load(
  '/models/samurai.glb',
  (gltf) => {
    character = gltf.scene;

    character.scale.setScalar(1);

    character.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    player.add(character);

    mixer = new THREE.AnimationMixer(character);

    gltf.animations.forEach((clip) => {
      console.log('Animation found:', clip.name);
    });

    const walkClip = gltf.animations.find((clip) =>
      /walk|run/i.test(clip.name)
    );

    const drawClip = gltf.animations.find((clip) =>
      /draw/i.test(clip.name)
    );

    if (walkClip) {
      walkAction = mixer.clipAction(walkClip);
      walkAction.setEffectiveWeight(0);
      walkAction.play();
    }

    if (drawClip) {
      drawAction = mixer.clipAction(drawClip);
    }

    document.getElementById('loading').classList.add('hidden');
    console.log('Samurai loaded!');
  },
  undefined,
  (error) => {
    console.error('Failed to load Samurai:', error);
    document.getElementById('loading').textContent =
      'FAILED TO LOAD SAMURAI - CHECK GLB FILE';
  }
);

// ============================
// MOVEMENT
// ============================

const keys = {};

window.addEventListener('keydown', (event) => {
  keys[event.code] = true;
});

window.addEventListener('keyup', (event) => {
  keys[event.code] = false;
});

const movementSpeed = 8;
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

  const smoothness = 1 - Math.exp(-8 * delta);
  camera.position.lerp(desiredPosition, smoothness);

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

  if (!nearGuide || dialogueOpen) {
    interactionPrompt.style.display = 'none';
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
    if (dialogueMode === 'report') {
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

  if (!nearGuide) return;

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
  house: 'House_4x5.gltf',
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

  model.position.set(x, y, z);
  model.scale.setScalar(scale);
  model.rotation.y = rotation;

  model.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  villageModelsGroup.add(model);

  return model;
}


 // ============================
 // SHENLONG PEAK - PROPER VILLAGE
 // ============================

// Create a house with consistent size and correct ground placement.
function placeHouse(x, z, rotation = 0, size = 9) {
  const original = villageModels.house;

  if (!original) {
    console.warn('House model has not loaded.');
    return;
  }

  const house = original.clone();

  house.rotation.y = rotation;
  house.scale.setScalar(1);

  house.updateMatrixWorld(true);

  // Measure the actual model dimensions.
  const bounds = new THREE.Box3().setFromObject(house);
  const dimensions = new THREE.Vector3();
  bounds.getSize(dimensions);

  const footprint = Math.max(dimensions.x, dimensions.z);

  if (footprint > 0) {
    house.scale.setScalar(size / footprint);
  }

  house.updateMatrixWorld(true);

  // Place the bottom of the house exactly on the ground.
  const finalBounds = new THREE.Box3().setFromObject(house);

  house.position.set(
    x,
    -finalBounds.min.y,
    z
  );

  house.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  villageModelsGroup.add(house);
  return house;
}

function buildShenlongVillage() {
  villageModelsGroup.clear();

  // --------------------------------
  // CENTRAL VILLAGE SQUARE
  // --------------------------------

  const square = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 38),
    new THREE.MeshStandardMaterial({
      color: 0x9b876b,
      roughness: 1
    })
  );

  square.rotation.x = -Math.PI / 2;
  square.position.set(0, 0.045, -30);
  square.receiveShadow = true;
  villageModelsGroup.add(square);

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

  // Elder's residence.
  placeHouse(0, -112, 0, 12);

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

const imp = new THREE.Group();
imp.name = 'ForestImp';

const impSkin = new THREE.MeshStandardMaterial({
  color: 0x526d42,
  roughness: 1
});

const impDark = new THREE.MeshStandardMaterial({
  color: 0x283b2b,
  roughness: 1
});

const impEyes = new THREE.MeshStandardMaterial({
  color: 0xff382e,
  emissive: 0xaa1100,
  emissiveIntensity: 2
});

const impBody = new THREE.Mesh(
  new THREE.SphereGeometry(0.65, 8, 7),
  impSkin
);
impBody.position.y = 1.05;
imp.add(impBody);

const impHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.48, 8, 7),
  impSkin
);
impHead.position.set(0, 1.9, 0.05);
imp.add(impHead);

// Pointed ears.
for (const side of [-1, 1]) {
  const ear = new THREE.Mesh(
    new THREE.ConeGeometry(0.17, 0.65, 5),
    impDark
  );
  ear.position.set(side * 0.48, 2.05, 0);
  ear.rotation.z = side * -0.8;
  imp.add(ear);
}

// Eyes.
for (const side of [-1, 1]) {
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 6, 6),
    impEyes
  );
  eye.position.set(side * 0.18, 1.95, 0.44);
  imp.add(eye);
}

// Arms and legs.
for (const side of [-1, 1]) {
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 0.8, 6),
    impSkin
  );
  arm.position.set(side * 0.65, 1.05, 0);
  arm.rotation.z = side * -0.4;
  imp.add(arm);

  const leg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.65, 6),
    impDark
  );
  leg.position.set(side * 0.27, 0.35, 0);
  imp.add(leg);
}

// Horns.
for (const side of [-1, 1]) {
  const horn = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.48, 5),
    impDark
  );
  horn.position.set(side * 0.25, 2.32, 0);
  horn.rotation.z = side * -0.35;
  imp.add(horn);
}

imp.traverse((object) => {
  if (object.isMesh) {
    object.castShadow = true;
    object.receiveShadow = true;
  }
});

imp.position.set(0, 0, -125);
scene.add(imp);

// Combat stats.
let impHealth = 100;
const impMaxHealth = 100;

let playerHealth = 100;
const playerMaxHealth = 100;

let playerXP = 0;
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
    `XP: ${playerXP}`;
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

  if (enemy === impEnemy) {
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
  getEnemies: () => [impEnemy, ...mission2Enemies],
  dealDamage: dealDominoDamage,
  addXP: (amount) => {
    playerXP += amount;
    updateCombatHUD();
  }
});

const SWORD_DAMAGE = 25;

function performAttack() {
  if (
    attackCooldown > 0 ||
    dialogueOpen ||
    playerHealth <= 0 ||
    playerRecovering
  ) return;

  attackCooldown = 0.65;

  const forward = new THREE.Vector3(
    Math.sin(player.rotation.y),
    0,
    Math.cos(player.rotation.y)
  );

  const candidates = [];
  if (!impDefeated) candidates.push(impEnemy);
  if (mission2Active) candidates.push(...mission2Enemies);

  // Same hit test as before (range 4, in front of the player),
  // but the nearest valid enemy is struck.
  let target = null;
  let targetDistance = Infinity;
  const toEnemy = new THREE.Vector3();

  for (const enemy of candidates) {
    if (enemy.defeated) continue;

    toEnemy.subVectors(enemy.model.position, player.position);
    toEnemy.y = 0;

    const distance = toEnemy.length();

    if (distance <= 4 && distance < targetDistance) {
      toEnemy.normalize();

      if (forward.dot(toEnemy) > 0.15) {
        target = enemy;
        targetDistance = distance;
      }
    }
  }

  // Only a successful hit triggers resonance. A miss does nothing.
  if (target) {
    domino.resolveHit(target, SWORD_DAMAGE);
  }
}


function defeatImp() {
  if (impDefeated) return;

  impDefeated = true;
  imp.visible = false;

  playerXP += 25;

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

  const enemyPositions = [
    { x: -10, z: -158, alpha: false },
    { x: 10, z: -166, alpha: false },
    { x: -4, z: -177, alpha: false },
    { x: 7, z: -184, alpha: true }
  ];

  enemyPositions.forEach((position, index) => {
    const model = imp.clone(true);

    model.position.set(position.x, 0, position.z);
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

  playerXP += enemy.xpReward;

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

        playerHealth = Math.max(
          0,
          playerHealth - Math.round(enemy.damage * domino.getEnemyDamageMultiplier())
        );

        updateCombatHUD();

        showCombatMessage(
          `-${Math.round(enemy.damage * domino.getEnemyDamageMultiplier())} VITALITY`,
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
  attackCooldown = Math.max(0, attackCooldown - delta);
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

      const impDamage = Math.round(10 * domino.getEnemyDamageMultiplier());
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

const healer = new THREE.Group();

const healerRobe = new THREE.MeshStandardMaterial({
  color: 0x426b72,
  roughness: 0.9
});

const healerSkin = new THREE.MeshStandardMaterial({
  color: 0xd4a47d,
  roughness: 1
});

const healerHair = new THREE.MeshStandardMaterial({
  color: 0xddd5bd,
  roughness: 1
});

const healerBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.42, 0.58, 1.6, 8),
  healerRobe
);

healerBody.position.y = 1.4;
healer.add(healerBody);

const healerHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.36, 10, 10),
  healerSkin
);

healerHead.position.y = 2.48;
healer.add(healerHead);

const healerHairMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.39, 8, 7),
  healerHair
);

healerHairMesh.scale.set(1, 0.55, 1);
healerHairMesh.position.y = 2.7;
healer.add(healerHairMesh);

healer.position.set(-25, 0, -39);

healer.traverse(object => {
  if (object.isMesh) {
    object.castShadow = true;
    object.receiveShadow = true;
  }
});

scene.add(healer);


// --------------------------------------------
// CREATE HEALER'S HOUSE
// --------------------------------------------

function createHealerHouse() {
  const house = new THREE.Group();

  const wall = new THREE.MeshStandardMaterial({
    color: 0xb9a78b,
    roughness: 1
  });

  const roof = new THREE.MeshStandardMaterial({
    color: 0x394c4c,
    roughness: 1,
    flatShading: true
  });

  const wood = new THREE.MeshStandardMaterial({
    color: 0x493529,
    roughness: 1
  });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(9, 5, 8),
    wall
  );

  body.position.y = 2.5;
  house.add(body);

  const roofMesh = new THREE.Mesh(
    new THREE.ConeGeometry(7.2, 3.5, 4),
    roof
  );

  roofMesh.position.y = 6.7;
  roofMesh.rotation.y = Math.PI / 4;
  house.add(roofMesh);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.6, 0.15),
    wood
  );

  door.position.set(0, 1.3, 4.08);
  house.add(door);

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
  // Move player to the healer's house.
  player.position.set(-25, 0, -48);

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

  // Move enemies back to their original spawn points.
  if (!impDefeated) {
    imp.position.set(0, 0, -125);
  }

  mission2Enemies.forEach((enemy, index) => {
    if (enemy.defeated) return;

    const positions = [
      [-10, -158],
      [10, -166],
      [-4, -177],
      [7, -178]
    ];

    const position = positions[index];

    if (position) {
      enemy.model.position.set(position[0], 0, position[1]);
    }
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


// ============================
// GAME LOOP
// ============================

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (mixer) mixer.update(delta);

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

 if (!playerRecovering) {
  if (keys['KeyW']) moveDirection.add(forward);
  if (keys['KeyS']) moveDirection.sub(forward);
  if (keys['KeyD']) moveDirection.add(right);
  if (keys['KeyA']) moveDirection.sub(right);
}

  isMoving = moveDirection.lengthSq() > 0;

  if (isMoving) {
    moveDirection.normalize();

    player.position.addScaledVector(
      moveDirection,
      movementSpeed * delta
    );

    player.rotation.y = Math.atan2(
      moveDirection.x,
      moveDirection.z
    );

    if (walkAction) {
      walkAction.setEffectiveWeight(1);
    }
  } else {
    if (walkAction) {
      walkAction.setEffectiveWeight(0);
    }
  }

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
updateCamera(delta);

renderer.render(scene, camera);
}

updateCamera(1);
animate();

// ============================
// RESIZE
// ============================

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});