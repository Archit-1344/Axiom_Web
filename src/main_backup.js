
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';

// ============================
// AXIOM - SHENLONG PEAK
// ============================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb9c8);
scene.fog = new THREE.Fog(0x9bb9c8, 35, 180);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  300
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

const groundGeometry = new THREE.PlaneGeometry(200, 200, 80, 80);
groundGeometry.rotateX(-Math.PI / 2);

const groundMaterial = new THREE.MeshStandardMaterial({
  color: 0x657b57,
  roughness: 1
});

const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.receiveShadow = true;
scene.add(ground);

// A path through the mountain
const path = new THREE.Mesh(
  new THREE.PlaneGeometry(7, 100),
  new THREE.MeshStandardMaterial({
    color: 0x9b8767,
    roughness: 1
  })
);

path.rotation.x = -Math.PI / 2;
path.position.set(0, 0.03, -20);
scene.add(path);

// ============================
// MOUNTAIN SCENERY
// ============================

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
  scene.add(mountain);
}

createMountain(-35, -55, 55, 27, 0x596b79);
createMountain(35, -60, 65, 30, 0x657987);
createMountain(-65, -40, 45, 24, 0x788b96);
createMountain(65, -45, 50, 25, 0x526575);
createMountain(0, -85, 85, 40, 0x43566a);
createMountain(-20, -100, 65, 32, 0x667c8b);
createMountain(45, -100, 75, 35, 0x536b7d);

// ============================
// TREES
// ============================

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.35, 2.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x594536 })
  );

  trunk.position.y = 1.25;

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 4, 7),
    new THREE.MeshStandardMaterial({
      color: 0x294f40,
      flatShading: true
    })
  );

  leaves.position.y = 3.2;

  const upperLeaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 3, 7),
    new THREE.MeshStandardMaterial({
      color: 0x396550,
      flatShading: true
    })
  );

  upperLeaves.position.y = 4.4;

  tree.add(trunk, leaves, upperLeaves);
  tree.scale.setScalar(scale);
  tree.position.set(x, 0, z);
  tree.rotation.y = Math.random() * Math.PI;

  scene.add(tree);
}

// Tree clusters
for (let i = 0; i < 100; i++) {
  const x = (Math.random() - 0.5) * 110;
  const z = -10 - Math.random() * 90;

  // Leave the central path relatively open
  if (Math.abs(x) < 6 && z > -55) continue;

  createTree(x, z, 0.7 + Math.random() * 1.2);
}

// ============================
// ROCKS
// ============================

for (let i = 0; i < 45; i++) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1 + Math.random() * 1.5, 0),
    new THREE.MeshStandardMaterial({
      color: 0x64717a,
      flatShading: true
    })
  );

  rock.position.set(
    (Math.random() - 0.5) * 100,
    0.3,
    -10 - Math.random() * 90
  );

  rock.scale.y = 0.6 + Math.random();
  rock.rotation.set(Math.random(), Math.random(), Math.random());
  scene.add(rock);
}

// ============================
// SHENLONG PEAK - VILLAGE HUB
// ============================

const village = new THREE.Group();
scene.add(village);

// Shared building materials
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

// Create a low-poly mountain house
function createHouse(x, z, scale = 1) {
  const house = new THREE.Group();

  // Main walls
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(6, 3.5, 5),
    wallMaterial
  );
  body.position.y = 1.75;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  // Wooden foundation
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(6.3, 0.35, 5.3),
    darkWoodMaterial
  );
  foundation.position.y = 0.2;
  house.add(foundation);

  // Roof - two sloping panels
  const leftRoof = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.3, 6),
    roofMaterial
  );
  leftRoof.position.set(-1.55, 3.85, 0);
  leftRoof.rotation.z = 0.48;
  leftRoof.castShadow = true;
  house.add(leftRoof);

  const rightRoof = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.3, 6),
    roofMaterial
  );
  rightRoof.position.set(1.55, 3.85, 0);
  rightRoof.rotation.z = -0.48;
  rightRoof.castShadow = true;
  house.add(rightRoof);

  // Front door
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 2.2, 0.15),
    darkWoodMaterial
  );
  door.position.set(0, 1.1, 2.56);
  house.add(door);

  // Door frame
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.18, 0.2),
    woodMaterial
  );
  doorFrame.position.set(0, 2.25, 2.62);
  house.add(doorFrame);

  // Front windows
  for (const windowX of [-2, 2]) {
    const windowMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.9, 0.15),
      warmLightMaterial
    );
    windowMesh.position.set(windowX, 2, 2.56);
    house.add(windowMesh);

    const windowFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.1, 0.2),
      woodMaterial
    );
    windowFrame.position.set(windowX, 2, 2.48);
    house.add(windowFrame);

    // Re-add glowing window on top of frame
    windowMesh.position.z = 2.60;
  }

  // Side support beams
  for (const beamX of [-2.8, 2.8]) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 3.5, 0.2),
      woodMaterial
    );
    beam.position.set(beamX, 1.75, 2.58);
    house.add(beam);
  }

  house.position.set(x, 0, z);
  house.scale.setScalar(scale);

  house.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  village.add(house);
}

// Create a traditional lantern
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

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.58, 0.35, 4),
    darkWoodMaterial
  );
  roof.position.y = 3.75;
  roof.rotation.y = Math.PI / 4;
  lantern.add(roof);

  const light = new THREE.PointLight(0xffa34d, 2, 9);
  light.position.y = 3.1;
  lantern.add(light);

  lantern.position.set(x, 0, z);
  village.add(lantern);
}

// Create wooden fence sections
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

  const postCount = Math.max(2, Math.floor(length / 2));

  for (let i = 0; i <= postCount; i++) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.8, 0.22),
      darkWoodMaterial
    );
    post.position.set(
      -length / 2 + (length / postCount) * i,
      0.9,
      0
    );
    fence.add(post);
  }

  fence.position.set(x, 0, z);
  fence.rotation.y = rotation;
  village.add(fence);
}

// ============================
// VILLAGE HOUSES
// ============================

// Left side of the main path
createHouse(-11, -17, 1);
createHouse(-12, -34, 0.9);
createHouse(-21, -25, 0.85);

// Right side of the main path
createHouse(11, -17, 1);
createHouse(12, -34, 0.9);
createHouse(21, -25, 0.85);

// ============================
// VILLAGE ENTRANCE GATE
// ============================

const gate = new THREE.Group();

// Left and right pillars
for (const x of [-5.5, 5.5]) {
  const pillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 4.5, 0.8),
    darkWoodMaterial
  );
  pillar.position.set(x, 2.25, 0);
  pillar.castShadow = true;
  gate.add(pillar);

  const stoneBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.5, 1.2),
    stoneMaterial
  );
  stoneBase.position.set(x, 0.25, 0);
  gate.add(stoneBase);
}

// Top crossbeam
const gateBeam = new THREE.Mesh(
  new THREE.BoxGeometry(12, 0.65, 0.9),
  woodMaterial
);
gateBeam.position.y = 4.3;
gate.add(gateBeam);

// Gate sign
const gateSign = new THREE.Mesh(
  new THREE.BoxGeometry(4.5, 1.1, 0.25),
  darkWoodMaterial
);
gateSign.position.set(0, 4.25, 0.55);
gate.add(gateSign);

// Decorative roof above entrance
const gateRoof = new THREE.Mesh(
  new THREE.ConeGeometry(7, 1.8, 4),
  roofMaterial
);
gateRoof.position.y = 5.35;
gateRoof.rotation.y = Math.PI / 4;
gate.add(gateRoof);

gate.position.set(0, 0, -8);
village.add(gate);

// ============================
// VILLAGE LANTERNS
// ============================

createLantern(-5, -15);
createLantern(5, -15);
createLantern(-5, -29);
createLantern(5, -29);

// ============================
// VILLAGE FENCES
// ============================

createFence(-15, -10, 9);
createFence(15, -10, 9);
createFence(-15, -40, 9);
createFence(15, -40, 9);

// ============================
// STONE DECORATIONS
// ============================

for (let i = 0; i < 18; i++) {
  const stone = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.35 + Math.random() * 0.3, 0),
    stoneMaterial
  );

  stone.position.set(
    (Math.random() - 0.5) * 12,
    0.15,
    -12 - Math.random() * 27
  );

  stone.rotation.set(Math.random(), Math.random(), Math.random());
  village.add(stone);
}

// ============================
// FIRST NPC - VILLAGE GUIDE
// ============================

const guide = new THREE.Group();
scene.add(guide);

// NPC materials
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

// Body
const guideBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.42, 0.58, 1.6, 7),
  guideRobe
);
guideBody.position.y = 1.45;
guide.add(guideBody);

// Head
const guideHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.38, 8, 8),
  guideSkin
);
guideHead.position.y = 2.55;
guide.add(guideHead);

// Hair
const guideHairMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.4, 8, 6),
  guideHair
);
guideHairMesh.scale.set(1, 0.55, 1);
guideHairMesh.position.y = 2.78;
guide.add(guideHairMesh);

// Belt
const guideBelt = new THREE.Mesh(
  new THREE.TorusGeometry(0.43, 0.09, 5, 8),
  guideCloth
);
guideBelt.rotation.x = Math.PI / 2;
guideBelt.position.y = 1.15;
guide.add(guideBelt);

// Arms
for (const side of [-1, 1]) {
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.16, 1.15, 6),
    guideRobe
  );

  arm.position.set(side * 0.52, 1.55, 0);
  arm.rotation.z = side * -0.18;
  guide.add(arm);
}

// Legs
for (const side of [-1, 1]) {
  const leg = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.75, 0.3),
    darkWoodMaterial
  );

  leg.position.set(side * 0.2, 0.38, 0);
  guide.add(leg);
}

// Position the guide inside the village entrance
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

// Create interaction prompt
const interactionPrompt = document.createElement('div');
interactionPrompt.id = 'interactionPrompt';
interactionPrompt.textContent = 'E  —  TALK';
document.getElementById('game').appendChild(interactionPrompt);

// Create dialogue box
const dialogueBox = document.createElement('div');
dialogueBox.id = 'dialogueBox';

dialogueBox.innerHTML = `
  <div id="dialogueName">VILLAGE GUIDE</div>
  <div id="dialogueText"></div>
  <div id="dialogueHint">PRESS E TO CONTINUE</div>
`;

document.getElementById('game').appendChild(dialogueBox);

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

// Mission system
let missionActive = false;
let missionExplored = false;
let missionCompleted = false;

const missionObjective = document.querySelector(
  '#hud .mission div:last-child'
);

function startGuideDialogue() {
  dialogueIndex = 0;
  dialogueOpen = true;

  interactionPrompt.style.display = 'none';
  dialogueBox.style.display = 'block';

  document.getElementById('dialogueText').textContent =
    guideDialogue[dialogueIndex];
}


function advanceGuideDialogue() {
  dialogueIndex++;

  if (dialogueIndex >= guideDialogue.length) {
    dialogueOpen = false;
    dialogueBox.style.display = 'none';

    // Start the first mission after the introduction
    if (!missionActive && !missionCompleted) {
      missionActive = true;

      missionObjective.textContent =
        'Explore the village and report back to the guide.';
    }

    return;
  }

  document.getElementById('dialogueText').textContent =
    guideDialogue[dialogueIndex];
}

// Dialogue after returning from exploration
const reportDialogue = [
  "Back already? I hope you took the time to look around.",
  "Good. Shenlong Peak will be your home for now. Learn its paths, its people, and its dangers.",
  "Your first steps here are complete. There is much more waiting for you."
];

let reportIndex = 0;

function startReportDialogue() {
  dialogueOpen = true;
  reportIndex = 0;

  interactionPrompt.style.display = 'none';
  dialogueBox.style.display = 'block';

  document.getElementById('dialogueName').textContent =
    'VILLAGE GUIDE';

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

    missionObjective.textContent =
      'A New Beginning — COMPLETED';

    return;
  }

  document.getElementById('dialogueText').textContent =
    reportDialogue[reportIndex];
}

// Check distance between player and guide
function updateGuideInteraction() {
  const distance = player.position.distanceTo(guide.position);

  // Player must leave the guide's area to count as exploration
  if (missionActive && distance > 12) {
    missionExplored = true;
  }

  nearGuide = distance < 4;

  if (nearGuide && !dialogueOpen) {
    if (missionActive && missionExplored) {
      interactionPrompt.textContent = 'E  —  REPORT BACK';
    } else {
      interactionPrompt.textContent = 'E  —  TALK';
    }

    interactionPrompt.style.display = 'block';
  } else {
    interactionPrompt.style.display = 'none';
  }
}

// E key interaction
window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyE' || event.repeat) return;

  if (dialogueOpen) {
    if (missionActive && missionExplored) {
      advanceReportDialogue();
    } else {
      advanceGuideDialogue();
    }

    return;
  }

  if (nearGuide) {
    if (missionActive && missionExplored) {
      startReportDialogue();
    } else if (!missionCompleted && !missionActive) {
      startGuideDialogue();
    }
  }
});


// ============================
// VILLAGE POINTS OF INTEREST
// ============================

// Helper: create a wooden signboard
function createSign(x, z, label) {
  const sign = new THREE.Group();

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.1, 0.18),
    darkWoodMaterial
  );
  board.position.y = 1.8;
  sign.add(board);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.2, 0.16),
      woodMaterial
    );
    post.position.set(side * 1.25, 1.1, 0);
    sign.add(post);
  }

  // Sign lettering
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

// Helper: create a circular wooden platform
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
  platform.receiveShadow = true;
  village.add(platform);
}

// ============================
// 1. TRAINING GROUND
// ============================

createPlatform(0, -45, 9, 0x75644e);

// Wooden practice posts
for (const x of [-5, 0, 5]) {
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.22, 3.5, 6),
    darkWoodMaterial
  );

  post.position.set(x, 1.9, -45);
  post.castShadow = true;
  village.add(post);

  const crossbar = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.18, 0.18),
    woodMaterial
  );

  crossbar.position.set(x, 2.5, -45);
  village.add(crossbar);
}

// Training dummies
for (const x of [-3, 3]) {
  const dummy = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.45, 1.5, 6),
    guideCloth
  );
  body.position.y = 1.6;
  dummy.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 7, 7),
    woodMaterial
  );
  head.position.y = 2.6;
  dummy.add(head);

  const arms = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.18, 0.18),
    woodMaterial
  );
  arms.position.y = 1.9;
  dummy.add(arms);

  dummy.position.set(x, 0, -49);
  village.add(dummy);
}

createSign(0, -34, 'Training Ground');

// ============================
// 2. HEALER'S HUT
// ============================

createHouse(-25, -39, 0.8);
createSign(-25, -32, 'Healer');

// Herb plants outside the hut
const herbMaterial = new THREE.MeshStandardMaterial({
  color: 0x567d45,
  roughness: 1
});

for (let i = 0; i < 9; i++) {
  const herb = new THREE.Group();

  for (let j = 0; j < 3; j++) {
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 1, 5),
      herbMaterial
    );

    leaf.position.y = 0.5;
    leaf.rotation.z = (j - 1) * 0.5;
    herb.add(leaf);
  }

  herb.position.set(
    -29 + Math.random() * 8,
    0,
    -35 + Math.random() * 5
  );

  village.add(herb);
}

// ============================
// 3. ELDER'S RESIDENCE
// ============================

createHouse(25, -39, 1.15);
createSign(25, -30, 'Elder');

// Stone steps
for (let i = 0; i < 3; i++) {
  const step = new THREE.Mesh(
    new THREE.BoxGeometry(4, 0.2, 1),
    stoneMaterial
  );

  step.position.set(25, 0.1 + i * 0.12, -32 + i * 0.8);
  village.add(step);
}

// ============================
// 4. OLD SHRINE
// ============================

createPlatform(0, -68, 6, 0x555b55);

// Shrine pillars
for (const x of [-3, 3]) {
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.3, 4, 7),
    darkWoodMaterial
  );

  pillar.position.set(x, 2, -68);
  village.add(pillar);
}

// Shrine crossbeam
const shrineBeam = new THREE.Mesh(
  new THREE.BoxGeometry(8, 0.5, 0.6),
  woodMaterial
);
shrineBeam.position.set(0, 4, -68);
village.add(shrineBeam);

// Shrine roof
const shrineRoof = new THREE.Mesh(
  new THREE.ConeGeometry(5, 1.5, 4),
  roofMaterial
);
shrineRoof.position.set(0, 4.9, -68);
shrineRoof.rotation.y = Math.PI / 4;
village.add(shrineRoof);

// Shrine altar
const altar = new THREE.Mesh(
  new THREE.BoxGeometry(2.5, 1.3, 1.5),
  stoneMaterial
);
altar.position.set(0, 0.75, -71);
village.add(altar);

// Shrine lanterns
createLantern(-4, -73);
createLantern(4, -73);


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

// Camera controls
let cameraYaw = 0;
let cameraPitch = 0.08;

let rightMouseDown = false;
let lastMouseX = 0;
let lastMouseY = 0;

// Right mouse button to rotate camera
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
  // Direction vectors based on camera rotation
  const right = new THREE.Vector3(
    Math.cos(cameraYaw),
    0,
    -Math.sin(cameraYaw)
  );

  const target = player.position.clone();
  target.y += 1.8;
  target.addScaledVector(right, 0.25);

  // Position camera behind and over the right shoulder
  const desiredPosition = player.position.clone();

  desiredPosition.x += Math.sin(cameraYaw) * cameraDistance;
  desiredPosition.z += Math.cos(cameraYaw) * cameraDistance;

  desiredPosition.addScaledVector(right, cameraShoulderOffset);

  desiredPosition.y += 2.2 + Math.sin(cameraPitch) * cameraDistance;

  // Smooth camera movement
  const smoothness = 1 - Math.exp(-8 * delta);
  camera.position.lerp(desiredPosition, smoothness);

  camera.lookAt(target);
}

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

  let moveDirection = new THREE.Vector3();

  if (keys['KeyW']) moveDirection.add(forward);
  if (keys['KeyS']) moveDirection.sub(forward);
  if (keys['KeyD']) moveDirection.add(right);
  if (keys['KeyA']) moveDirection.sub(right);

  isMoving = moveDirection.lengthSq() > 0;

  if (isMoving) {
    moveDirection.normalize();

    player.position.addScaledVector(moveDirection, movementSpeed * delta);

    // Face the movement direction
    player.rotation.y = Math.atan2(moveDirection.x, moveDirection.z);

    if (walkAction) {
      walkAction.setEffectiveWeight(1);
    }
  } else {
    if (walkAction) {
      walkAction.setEffectiveWeight(0);
    }
  }

  updateGuideInteraction();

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


/* =====================================
   SHENLONG PEAK - VILLAGE MODEL SYSTEM
===================================== */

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

  village.add(model);

  return model;
}

loadVillageAssets().then(() => {
  buildShenlongVillage();
});


/* =====================================
   SHENLONG PEAK - MAIN VILLAGE LAYOUT
===================================== */

function buildShenlongVillage() {

  // VILLAGE ENTRANCE
  placeVillageModel('gate', 0, 0, 0, 1.5);

  // CENTRAL ROAD
  for (let z = -8; z >= -48; z -= 10) {
    placeVillageModel('roadEnd', 0, 0.02, z, 1.5);
  }

  // CENTRAL SQUARE
  placeVillageModel('roadCross', 0, 0.03, -25, 1.5);

  // MARKETPLACE
  placeVillageModel('marketStall', 15, 0, -24, 1.3);
  placeVillageModel('marketStall', 23, 0, -24, 1.3, Math.PI);
  placeVillageModel('barrel', 13, 0, -19, 1);
  placeVillageModel('basket', 18, 0, -19, 1);
  placeVillageModel('pot', 24, 0, -19, 1);

  // RESIDENTIAL DISTRICT
  placeVillageModel('house', -22, 0, -20, 1);
  placeVillageModel('house', -38, 0, -30, 1, Math.PI / 2);
  placeVillageModel('house', -22, 0, -42, 1, Math.PI);

  // ELDER'S RESIDENCE
  placeVillageModel('house', 28, 0, -52, 1.3);

  // HEALER'S RESIDENCE
  placeVillageModel('house', -28, 0, -55, 0.9);

  // TRAINING AREA
  placeVillageModel('barrel', -5, 0, -55, 1);
  placeVillageModel('crate', 5, 0, -55, 1);

  // SHRINE APPROACH
  placeVillageModel('roadCorner', 0, 0.03, -65, 1.5);
  placeVillageModel('gate', 0, 0, -82, 1.2);

  // TREES
  placeVillageModel('plumTree', -45, 0, -15, 1.5);
  placeVillageModel('plumTree', 43, 0, -18, 1.5);
  placeVillageModel('plumTree', -45, 0, -48, 1.5);
  placeVillageModel('plumTree', 42, 0, -52, 1.5);

  // FENCES
  placeVillageModel('fence', -32, 0, -17, 1);
  placeVillageModel('fence', -32, 0, -25, 1);
  placeVillageModel('fence', 35, 0, -42, 1);
  placeVillageModel('fence', 35, 0, -50, 1);

  console.log('Shenlong Peak layout created!');
}

