import * as THREE from 'three';
import { lampMaps } from './surfaces.js';

// ============================================================
// AXIOM - SHENLONG PEAK TRAINING GROUNDS + MASTER'S HOUSE
//
// A walled dojo compound in the free pocket east of the village
// square, reached by a short path between the east-street houses.
//
//            north (-z)
//   +-------------------------------+
//   |        [ MASTER'S HOUSE ]     |
//   |         porch + door          |
//   |   banner   master   banner    |
//   |  (path)                       |
//   |  dummy      brace     stone   |
//   |  rack  bench  barrel  tree    |
//   +--GATE--------------------------+
//            south (+z)
//
// Everything is built from primitives (no model files), uses
// worldColliders for solidity, and returns the spots the
// existing training logic in main.js should use.
// ============================================================

// ---------- layout (world units) ----------

const CX = 50.8;          // compound centre x
const CZ = -40.5;         // compound centre z
const HX = 10.5;          // half width: local x runs -10.5 .. 10.5
const Z_N = -14.5;        // north fence (local z)
const Z_S = 15.5;         // south fence (local z)
const GATE_Z = 3.5;       // gate centre (local z) -> world z = -37
const GATE_HALF = 2.5;    // half width of the opening
const HALL_Z = -8.8;      // master's house centre (local z)

export function createTrainingGrounds({
  scene,
  colliders,          // pass worldColliders
  addBoxCollider,     // (list, minX, maxX, minZ, maxZ)
  addCircleCollider   // (list, x, z, r)
}) {
  const root = new THREE.Group();
  root.name = 'TrainingGrounds';
  root.position.set(CX, 0, CZ);
  scene.add(root);

  // local -> world helpers
  const W = (lx, lz) => ({ x: CX + lx, z: CZ + lz });
  const boxCol = (x0, x1, z0, z1) =>
    addBoxCollider(colliders, CX + x0, CX + x1, CZ + z0, CZ + z1);
  const circCol = (x, z, r) =>
    addCircleCollider(colliders, CX + x, CZ + z, r);

  // ---------- materials ----------

  const M = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 1, ...extra });

  const mat = {
    plaster: M(0xd9ccb0),
    timber: M(0x4a3224),
    timberLight: M(0x7a5a3e),
    timberDark: M(0x2a2420),
    roof: M(0x2d3a45, { flatShading: true }),
    lacquer: M(0x9a2a24, { roughness: 0.7 }),
    gold: M(0xd1a24a, { roughness: 0.5, metalness: 0.3, emissive: 0x6a4a12, emissiveIntensity: 0.6 }),
    stone: M(0x80827c, { flatShading: true }),
    stoneDark: M(0x5b5e5b, { flatShading: true }),
    straw: M(0xc9b27a),
    paper: M(0xffe6b0, { emissive: 0xffb35a, emissiveIntensity: 0.5 }),
    glow: M(0xffb45c, { ...lampMaps, emissive: 0xff8a24, emissiveIntensity: 4 }),
    rune: M(0x8fe3ff, { emissive: 0x2d9fe0, emissiveIntensity: 1.6 }),
    banner: M(0x8a1f1f),
    blossomA: M(0xe9a9bd, { flatShading: true }),
    blossomB: M(0xf3c6d3, { flatShading: true }),
    iron: M(0x34373a, { roughness: 0.8 })
  };

  // ---------- small builders ----------

  const place = (parent, mesh, x, y, z) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const box = (parent, w, h, d, m, x, y, z) =>
    place(parent, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z);

  const cyl = (parent, rt, rb, h, m, x, y, z, seg = 10) =>
    place(parent, new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m), x, y, z);

  // Square/rectangular roof, optionally truncated (k = top size / bottom size).
  function roofMesh(halfW, halfD, h, k, material) {
    const g = new THREE.CylinderGeometry(Math.SQRT2 * k, Math.SQRT2, h, 4, 1);
    g.rotateY(Math.PI / 4); // corners -> axis-aligned rectangle of half-size 1
    const m = new THREE.Mesh(g, material);
    m.scale.set(halfW, 1, halfD);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Canvas-lettered wooden sign. Faces +z (and -z when double).
  function makeSign(text, w, h, double = false) {
    const g = new THREE.Group();

    g.add(new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.12),
      mat.timberDark
    ));

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = Math.round(1024 * h / w);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#2b1d17';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#b8914f';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    let fs = canvas.height * 0.5;
    ctx.font = `bold ${fs}px Georgia, serif`;
    while (ctx.measureText(text).width > canvas.width * 0.86 && fs > 12) {
      fs -= 2;
      ctx.font = `bold ${fs}px Georgia, serif`;
    }
    ctx.fillStyle = '#ecd7a6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const faceMat = new THREE.MeshBasicMaterial({ map: tex });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), faceMat);
    front.position.z = 0.065;
    g.add(front);

    if (double) {
      const back = front.clone();
      back.rotation.y = Math.PI;
      back.position.z = -0.065;
      g.add(back);
    }

    return g;
  }

  // Glowing paper screen with a timber lattice. Faces +z.
  function lattice(parent, w, h, x, y, z, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);

    box(g, w, h, 0.06, mat.paper, 0, 0, 0).castShadow = false;

    const t = 0.1, d = 0.14;
    box(g, w + 0.2, t, d, mat.timber, 0, h / 2, 0);
    box(g, w + 0.2, t, d, mat.timber, 0, -h / 2, 0);
    box(g, t, h, d, mat.timber, -w / 2, 0, 0);
    box(g, t, h, d, mat.timber, w / 2, 0, 0);

    const cols = Math.max(1, Math.round(w / 0.9));
    for (let i = 1; i < cols; i++) {
      box(g, 0.05, h, d * 0.7, mat.timber, -w / 2 + (i * w) / cols, 0, 0);
    }
    const rows = Math.max(1, Math.round(h / 0.85));
    for (let i = 1; i < rows; i++) {
      box(g, w, 0.05, d * 0.7, mat.timber, 0, -h / 2 + (i * h) / rows, 0);
    }
    return g;
  }

  function stoneLantern(parent, x, z, col) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    parent.add(g);

    box(g, 0.95, 0.22, 0.95, mat.stone, 0, 0.11, 0);
    cyl(g, 0.17, 0.22, 1.0, mat.stone, 0, 0.72, 0, 8);
    box(g, 0.8, 0.14, 0.8, mat.stone, 0, 1.3, 0);
    const fire = box(g, 0.5, 0.5, 0.5, mat.glow, 0, 1.62, 0);
    fire.castShadow = false;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0, Math.SQRT2 * 0.62, 0.5, 4).rotateY(Math.PI / 4),
      mat.stoneDark
    );
    place(g, cap, 0, 2.1, 0);
    place(g, new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat.stone), 0, 2.42, 0);

    if (col) col(x, z, 0.5);
    return g;
  }

  // ---------- textures ----------

  function makeSandTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#c2ad82';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 900; i++) {
      const v = Math.random();
      ctx.fillStyle = v > 0.5 ? 'rgba(150,126,90,0.28)' : 'rgba(235,220,185,0.25)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    // Raked lines.
    for (let y = 4; y < 256; y += 8) {
      ctx.strokeStyle = 'rgba(120,98,66,0.38)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(240,226,190,0.32)';
      ctx.beginPath();
      ctx.moveTo(0, y + 2.2);
      ctx.lineTo(256, y + 2.2);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // ============================================================
  // GROUND
  // ============================================================

  const sandTex = makeSandTexture();
  const floorW = HX * 2;
  const floorD = Z_S - Z_N;
  sandTex.repeat.set(floorW / 3.5, floorD / 3.5);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(floorW, floorD),
    new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.05, (Z_N + Z_S) / 2);
  floor.receiveShadow = true;
  root.add(floor);

  // Dirt path from the village square to the gate (world space).
  const lead = new THREE.Group();
  scene.add(lead);

  const leadPath = new THREE.Mesh(
    new THREE.PlaneGeometry(CX - HX - 20, 5),
    new THREE.MeshStandardMaterial({ color: 0x9b876b, roughness: 1 })
  );
  leadPath.rotation.x = -Math.PI / 2;
  leadPath.position.set((CX - HX + 20) / 2, 0.05, CZ + GATE_Z);
  leadPath.receiveShadow = true;
  lead.add(leadPath);

  // Stepping-stone path inside: gate -> porch.
  const stepGeo = new THREE.CylinderGeometry(0.55, 0.6, 0.07, 7);
  const steps = [];
  for (let x = -9.6; x <= -0.2; x += 1.5) steps.push([x, GATE_Z]);
  for (let z = GATE_Z - 1.5; z >= -1.6; z -= 1.5) steps.push([0, z]);
  steps.forEach(([x, z], i) => {
    const s = new THREE.Mesh(stepGeo, i % 2 ? mat.stone : mat.stoneDark);
    s.position.set(x, 0.085, z);
    s.rotation.y = i * 0.7;
    s.receiveShadow = true;
    root.add(s);
  });

  // ============================================================
  // FENCE (instanced) + COLLIDERS
  // ============================================================

  const posts = [];
  const rails = [];

  function fenceRun(x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 2.4));
    const dx = (x1 - x0) / len;
    const dz = (z1 - z0) / len;
    const ang = Math.atan2(-dz, dx);

    for (let i = 0; i <= n; i++) {
      posts.push([x0 + dx * (len * i / n), z0 + dz * (len * i / n)]);
    }
    for (let i = 0; i < n; i++) {
      const mx = x0 + dx * (len * (i + 0.5) / n);
      const mz = z0 + dz * (len * (i + 0.5) / n);
      const L = len / n - 0.1;
      rails.push([mx, 0.55, mz, L, ang]);
      rails.push([mx, 1.1, mz, L, ang]);
    }

    if (Math.abs(dx) > 0.5) {
      boxCol(Math.min(x0, x1), Math.max(x0, x1), z0 - 0.3, z0 + 0.3);
    } else {
      boxCol(x0 - 0.3, x0 + 0.3, Math.min(z0, z1), Math.max(z0, z1));
    }
  }

  const gateN = GATE_Z - GATE_HALF; // 1.0
  const gateS = GATE_Z + GATE_HALF; // 6.0

  fenceRun(-HX, Z_N, HX, Z_N);          // north
  fenceRun(HX, Z_N, HX, Z_S);           // east
  fenceRun(-HX, Z_S, HX, Z_S);          // south
  fenceRun(-HX, Z_N, -HX, gateN);       // west, north of gate
  fenceRun(-HX, gateS, -HX, Z_S);       // west, south of gate

  const fenceWood = M(0x6a4a33);
  const postMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.24, 1.5, 0.24), fenceWood, posts.length
  );
  const railMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.13, 0.13), fenceWood, rails.length
  );
  const o = new THREE.Object3D();

  posts.forEach(([x, z], i) => {
    o.position.set(x, 0.75, z);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    o.updateMatrix();
    postMesh.setMatrixAt(i, o.matrix);
  });
  rails.forEach(([x, y, z, L, ang], i) => {
    o.position.set(x, y, z);
    o.rotation.set(0, ang, 0);
    o.scale.set(L, 1, 1);
    o.updateMatrix();
    railMesh.setMatrixAt(i, o.matrix);
  });
  [postMesh, railMesh].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    root.add(m);
  });

  // ============================================================
  // GATE (red mon gate over the entrance)
  // ============================================================

  (function buildGate() {
    const G = new THREE.Group();
    G.position.set(-HX, 0, GATE_Z);
    root.add(G);

    for (const s of [-1, 1]) {
      cyl(G, 0.4, 0.46, 5.6, mat.lacquer, 0, 2.95, s * GATE_HALF, 12);
      cyl(G, 0.6, 0.65, 0.35, mat.stoneDark, 0, 0.18, s * GATE_HALF, 10);
      circCol(-HX, GATE_Z + s * GATE_HALF, 0.55);
    }

    const span = GATE_HALF * 2;
    box(G, 0.3, 0.32, span + 1.4, mat.lacquer, 0, 4.35, 0);          // nuki
    box(G, 0.7, 0.42, span + 3.0, mat.timberDark, 0, 5.85, 0);       // kasagi
    box(G, 0.5, 0.2, span + 2.6, mat.lacquer, 0, 5.52, 0);           // shimaki

    for (const s of [-1, 1]) {                                        // upturned tips
      const tip = box(G, 0.7, 0.42, 1.4, mat.timberDark, 0, 6.02, s * (span / 2 + 1.7));
      tip.rotation.x = -s * 0.24;
    }

    // Plaque between the two beams, readable from both sides.
    const plaque = makeSign('TRAINING GROUNDS', span - 0.5, 0.8, true);
    plaque.rotation.y = Math.PI / 2;
    plaque.position.set(0, 4.93, 0);
    G.add(plaque);
  })();

  // ============================================================
  // MASTER'S HOUSE
  // ============================================================

  (function buildHall() {
    const H = new THREE.Group();
    H.name = 'MastersHouse';
    H.position.set(0, 0, HALL_Z);
    root.add(H);

    const WALL_TOP = 5.1;

    // Plinth + walls.
    box(H, 12.8, 0.5, 9.9, mat.stone, 0, 0.25, 0);
    box(H, 12, 4.6, 9, mat.plaster, 0, 2.8, 0);

    // Timber frame: posts and beams.
    for (const x of [-6, -2.85, 2.85, 6]) {
      for (const z of [-4.5, 4.5]) box(H, 0.34, 4.6, 0.34, mat.timber, x, 2.8, z);
    }
    for (const z of [-1.6, 1.6]) {
      for (const x of [-6, 6]) box(H, 0.34, 4.6, 0.34, mat.timber, x, 2.8, z);
    }
    for (const y of [0.72, 4.95]) {
      for (const z of [-4.5, 4.5]) box(H, 12.3, 0.3, 0.36, mat.timber, 0, y, z);
      for (const x of [-6, 6]) box(H, 0.36, 0.3, 9.3, mat.timber, x, y, 0);
    }

    // Front: sliding doors + two windows + name board.
    lattice(H, 5.4, 3.3, 0, 2.2, 4.54);
    lattice(H, 1.8, 1.6, -4.4, 3.2, 4.54);
    lattice(H, 1.8, 1.6, 4.4, 3.2, 4.54);

    const board = makeSign('SHENLONG DOJO', 4.2, 0.78);
    board.position.set(0, 4.38, 4.58);
    H.add(board);

    // Sides and back.
    for (const s of [-1, 1]) lattice(H, 2.0, 1.6, s * 6.04, 3.1, 0, s * Math.PI / 2);
    lattice(H, 1.8, 1.6, -3.5, 3.1, -4.54, Math.PI);
    lattice(H, 1.8, 1.6, 3.5, 3.1, -4.54, Math.PI);

    // Lower skirt roof (truncated hip) - reaches over the porch.
    const lower = roofMesh(7.2, 6.55, 1.7, 0.55, mat.roof);
    place(H, lower, 0, WALL_TOP + 0.85, 0.95);

    // Red eave trim + upturned corner tips.
    box(H, 14.5, 0.28, 0.3, mat.lacquer, 0, WALL_TOP + 0.04, 0.95 + 6.55);
    box(H, 14.5, 0.28, 0.3, mat.lacquer, 0, WALL_TOP + 0.04, 0.95 - 6.55);
    box(H, 0.3, 0.28, 13.2, mat.lacquer, 7.2, WALL_TOP + 0.04, 0.95);
    box(H, 0.3, 0.28, 13.2, mat.lacquer, -7.2, WALL_TOP + 0.04, 0.95);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 5), mat.timberDark);
        place(H, tip, sx * 7.25, WALL_TOP + 0.35, 0.95 + sz * 6.6);
        tip.rotation.z = -sx * 0.55;
        tip.rotation.x = sz * 0.55;
      }
    }

    // Upper storey.
    const UP_Y = WALL_TOP + 1.7;             // top of skirt roof
    box(H, 7.0, 2.0, 6.0, mat.plaster, 0, UP_Y + 1.0, 0.95);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box(H, 0.3, 2.0, 0.3, mat.timber, sx * 3.5, UP_Y + 1.0, 0.95 + sz * 3.0);
      }
    }
    box(H, 7.3, 0.25, 6.3, mat.timber, 0, UP_Y + 2.0, 0.95);
    for (const x of [-2.2, 0, 2.2]) {
      lattice(H, 1.3, 1.1, x, UP_Y + 1.05, 0.95 + 3.04);
    }
    lattice(H, 1.6, 1.1, 0, UP_Y + 1.05, 0.95 - 3.04, Math.PI);
    for (const s of [-1, 1]) {
      lattice(H, 1.6, 1.1, s * 3.54, UP_Y + 1.05, 0.95, s * Math.PI / 2);
    }

    // Upper hip roof + gold finial.
    const UP_EAVE = UP_Y + 2.12;
    place(H, roofMesh(4.6, 4.1, 1.9, 0, mat.roof), 0, UP_EAVE + 0.95, 0.95);
    box(H, 9.4, 0.26, 0.3, mat.lacquer, 0, UP_EAVE + 0.02, 0.95 + 4.1);
    box(H, 9.4, 0.26, 0.3, mat.lacquer, 0, UP_EAVE + 0.02, 0.95 - 4.1);
    box(H, 0.3, 0.26, 8.5, mat.lacquer, 4.6, UP_EAVE + 0.02, 0.95);
    box(H, 0.3, 0.26, 8.5, mat.lacquer, -4.6, UP_EAVE + 0.02, 0.95);
    cyl(H, 0.06, 0.12, 0.9, mat.gold, 0, UP_EAVE + 2.3, 0.95, 8);
    place(H, new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat.gold),
      0, UP_EAVE + 2.85, 0.95);

    // ---- Porch ----
    box(H, 13.2, 0.1, 2.45, mat.timberLight, 0, 0.05, 6.175).castShadow = false;
    box(H, 13.6, 0.38, 0.45, mat.timber, 0, 5.0, 6.9);               // porch beam

    for (const x of [-6.2, -3.0, 3.0, 6.2]) {
      cyl(H, 0.22, 0.26, 4.95, mat.lacquer, x, 2.57, 6.9, 10);
      circCol(x, HALL_Z + 6.9, 0.32);
    }

    // Hanging paper lanterns.
    for (const x of [-1.7, 1.7]) {
      cyl(H, 0.02, 0.02, 0.5, mat.timberDark, x, 4.6, 6.9, 4);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), mat.glow);
      lamp.scale.y = 1.3;
      place(H, lamp, x, 4.0, 6.9).castShadow = false;
    }

    // Taiko drum on a stand (right side of the porch).
    const drumSkin = M(0xe3d3ad);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.95, 20), mat.lacquer);
    drum.rotation.x = Math.PI / 2;
    place(H, drum, 4.65, 1.55, 6.4);
    for (const s of [-1, 1]) {
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.68, 20), drumSkin);
      face.position.set(4.65, 1.55, 6.4 + s * 0.48);
      face.rotation.y = s > 0 ? 0 : Math.PI;
      H.add(face);
    }
    for (const dx of [-0.6, 0.6]) {
      const leg = box(H, 0.16, 1.2, 0.16, mat.timber, 4.65 + dx, 0.65, 6.4);
      leg.rotation.z = dx * -0.2;
    }
    box(H, 1.5, 0.12, 0.16, mat.timber, 4.65, 1.05, 6.4);
    circCol(4.65, HALL_Z + 6.4, 0.85);

    // Slab steps at the porch edge.
    box(H, 3.4, 0.1, 0.7, mat.stone, 0, 0.06, 7.75).castShadow = false;

    // Firewood stack under the west eave.
    const logGeo = new THREE.CylinderGeometry(0.17, 0.17, 2.1, 7);
    for (let row = 0; row < 3; row++) {
      const count = 5 - row;
      for (let i = 0; i < count; i++) {
        const log = new THREE.Mesh(logGeo, i % 2 ? mat.timber : mat.timberLight);
        log.rotation.x = Math.PI / 2;
        place(H, log,
          -7.2 + (i - (count - 1) / 2) * 0.36, 0.2 + row * 0.32, 2.0);
      }
    }

    // Colliders: house body (plinth) and woodpile.
    boxCol(-6.4, 6.4, HALL_Z - 4.95, HALL_Z + 4.95);
    boxCol(-8.3, -6.4, HALL_Z + 0.6, HALL_Z + 3.4);

  })();

  // ============================================================
  // YARD FEATURES
  // ============================================================

  // Training pads (coloured rings on lighter sand).
  const padSand = new THREE.MeshStandardMaterial({ color: 0xd2bf93, roughness: 1 });

  function pad(x, z, r, color) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40), padSand);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.062, z);
    disc.receiveShadow = true;
    root.add(disc);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.16, r, 40),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.07, z);
    root.add(ring);
  }

  const DUMMY_L = { x: -6.5, z: 7 };
  const BRACE_L = { x: 0, z: 10.5 };
  const STONE_L = { x: 6.5, z: 7 };

  pad(DUMMY_L.x, DUMMY_L.z, 2.7, 0xa83b35);   // offence - red
  pad(BRACE_L.x, BRACE_L.z, 2.5, 0xd1a24a);   // defence - gold

  // Dragon Stone platform (magic) with runes and four crystal pillars.
  const platform = cyl(root, 3.45, 3.6, 0.14, mat.stoneDark, STONE_L.x, 0.07, STONE_L.z, 24);
  platform.castShadow = false;

  const runeRing = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.3, 48),
    new THREE.MeshBasicMaterial({
      color: 0x6fc8ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide
    })
  );
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.set(STONE_L.x, 0.155, STONE_L.z);
  root.add(runeRing);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rune = box(root, 0.22, 0.03, 0.62, mat.rune,
      STONE_L.x + Math.cos(a) * 2.85, 0.16, STONE_L.z + Math.sin(a) * 2.85);
    rune.rotation.y = -a;
    rune.castShadow = false;
  }

  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const px = STONE_L.x + Math.cos(a) * 3.3;
    const pz = STONE_L.z + Math.sin(a) * 3.3;

    cyl(root, 0.3, 0.38, 1.7, mat.stone, px, 0.85, pz, 6);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), mat.rune);
    place(root, gem, px, 2.0, pz);
    circCol(px, pz, 0.45);
  }

  // Sandbags around the brace post.
  const bagGeo = new THREE.SphereGeometry(0.5, 8, 6);
  [[-1.9, 10.9, 0.4], [1.8, 11.3, -0.5]].forEach(([x, z, r]) => {
    const bag = new THREE.Mesh(bagGeo, mat.straw);
    bag.scale.set(1, 0.65, 0.7);
    bag.rotation.y = r;
    place(root, bag, x, 0.33, z);
    circCol(x, z, 0.55);
  });

  // Weapon rack (south side, faces the yard).
  (function weaponRack() {
    const R = new THREE.Group();
    R.position.set(-4, 0, 14.5);
    root.add(R);

    for (const x of [-1.2, 1.2]) {
      box(R, 0.18, 2.3, 0.18, mat.timber, x, 1.15, 0);
      box(R, 0.18, 0.14, 0.9, mat.timber, x, 0.07, 0);
    }
    box(R, 2.6, 0.14, 0.14, mat.timber, 0, 1.95, 0);
    box(R, 2.6, 0.14, 0.14, mat.timber, 0, 1.15, 0);

    for (let i = 0; i < 4; i++) {
      const sword = cyl(R, 0.045, 0.06, 1.9, mat.timberLight, -0.85 + i * 0.3, 1.1, 0.12, 6);
      sword.rotation.x = -0.1;
    }
    for (const x of [0.85, 1.05]) {
      cyl(R, 0.04, 0.04, 3.0, mat.timber, x, 1.55, -0.12, 5);
      place(R, new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 5), mat.iron), x, 3.2, -0.12);
    }
    boxCol(-5.4, -2.6, 14.0, 15.1);
  })();

  // Bench and water barrel.
  (function benchAndBarrel() {
    const B = new THREE.Group();
    B.position.set(3.2, 0, 14.4);
    root.add(B);
    box(B, 2.6, 0.16, 0.62, mat.timberLight, 0, 0.62, 0);
    for (const x of [-1.0, 1.0]) box(B, 0.16, 0.6, 0.5, mat.timber, x, 0.3, 0);
    boxCol(1.8, 4.6, 14.0, 14.9);

    const barrel = cyl(root, 0.55, 0.5, 1.15, mat.timber, 6.4, 0.58, 14.3, 12);
    for (const y of [0.3, 0.88]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.035, 5, 14), mat.iron);
      band.rotation.x = Math.PI / 2;
      band.position.set(6.4, y, 14.3);
      root.add(band);
    }
    const water = cyl(root, 0.46, 0.46, 0.04, M(0x2f5f78, { roughness: 0.3 }), 6.4, 1.15, 14.3, 12);
    water.castShadow = false;
    circCol(6.4, 14.3, 0.6);
    barrel.receiveShadow = true;
  })();

  // Banners flanking the porch.
  const banners = [];
  for (const sx of [-1, 1]) {
    const x = sx * 5.4;
    const z = 0.9;

    cyl(root, 0.1, 0.13, 5.4, mat.timberDark, x, 2.7, z, 6);
    box(root, 1.6, 0.1, 0.1, mat.timberDark, x, 5.1, z);
    place(root, new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat.gold), x, 5.55, z);
    circCol(x, z, 0.3);

    const pivot = new THREE.Group();
    pivot.position.set(x, 5.05, z + 0.12);   // hangs just in front of the pole
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.0, 0.05), mat.banner);
    cloth.position.y = -1.5;
    cloth.castShadow = true;
    pivot.add(cloth);
    for (const s of [-1, 1]) {
      const crest = new THREE.Mesh(
        new THREE.CircleGeometry(0.36, 20),
        new THREE.MeshBasicMaterial({ color: 0xd8b04c, side: THREE.DoubleSide })
      );
      crest.position.set(0, -1.1, s * 0.03);
      pivot.add(crest);
    }
    root.add(pivot);
    banners.push({ pivot, phase: sx * 1.3 });
  }

  // Stone lanterns inside the gate and beside the porch path.
  stoneLantern(root, -9.4, GATE_Z - 3.2, circCol);
  stoneLantern(root, -9.4, GATE_Z + 3.2, circCol);
  stoneLantern(root, -2.6, -1.0, circCol);
  stoneLantern(root, 2.6, -1.0, circCol);

  // Lanterns on the lead-in path, just outside the gate (world space).
  const outer = new THREE.Group();
  scene.add(outer);
  const worldCol = (x, z, r) => addCircleCollider(colliders, x, z, r);
  stoneLantern(outer, CX - HX - 2.4, CZ + GATE_Z - 3.1, worldCol);
  stoneLantern(outer, CX - HX - 2.4, CZ + GATE_Z + 3.1, worldCol);

  // Signpost at the edge of the village square.
  (function signpost() {
    const x = 23.2, z = CZ + GATE_Z - 3.4;
    cyl(outer, 0.12, 0.15, 3.2, mat.timberDark, x, 1.6, z, 6);
    const sign = makeSign('TRAINING GROUNDS  >', 3.6, 0.8, true);
    sign.rotation.y = Math.PI / 2;
    sign.position.set(x, 3.0, z);
    outer.add(sign);
    addCircleCollider(colliders, x, z, 0.3);
  })();

  // Blossom tree in the south-east corner + drifting petals.
  const treeX = 8.2, treeZ = 12.0;
  (function blossomTree() {
    const trunk = cyl(root, 0.3, 0.46, 3.4, mat.timber, treeX, 1.7, treeZ, 8);
    trunk.rotation.z = 0.08;
    const limbs = [[-0.9, 3.2, 0.3, 0.9], [1.0, 3.3, -0.4, -0.9], [0.1, 3.6, 0.9, 0.1]];
    limbs.forEach(([dx, y, dz, rz]) => {
      const limb = cyl(root, 0.1, 0.18, 1.8, mat.timber, treeX + dx * 0.5, y, treeZ + dz * 0.5, 6);
      limb.rotation.z = rz;
    });
    const blobs = [
      [0.2, 4.7, 0, 1.7, mat.blossomA], [-1.5, 4.2, 0.6, 1.25, mat.blossomB],
      [1.6, 4.1, -0.7, 1.3, mat.blossomA], [0.1, 5.5, 0.2, 1.1, mat.blossomB],
      [-0.7, 4.0, -1.1, 1.0, mat.blossomA]
    ];
    blobs.forEach(([dx, y, dz, r, m]) => {
      place(root, new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), m),
        treeX + dx, y, treeZ + dz);
    });
    circCol(treeX, treeZ, 0.6);
  })();

  const PETALS = 60;
  const petalPos = new Float32Array(PETALS * 3);
  const petalSeed = [];
  for (let i = 0; i < PETALS; i++) {
    petalPos[i * 3] = treeX + (Math.random() - 0.5) * 7;
    petalPos[i * 3 + 1] = Math.random() * 5;
    petalPos[i * 3 + 2] = treeZ + (Math.random() - 0.5) * 6;
    petalSeed.push(Math.random() * Math.PI * 2);
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petals = new THREE.Points(
    petalGeo,
    new THREE.PointsMaterial({
      color: 0xf6c1d0, size: 0.15, transparent: true, opacity: 0.9, depthWrite: false
    })
  );
  petals.frustumCulled = false;
  root.add(petals);

  // ============================================================
  // MASTER DRESSING (beard, topknot, wooden sword)
  // ============================================================

  function adornMaster(group) {
    const white = M(0xe6e2d6);

    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 6), white);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 2.2, 0.3);
    group.add(beard);

    for (const s of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.08), white);
      brow.position.set(s * 0.16, 2.67, 0.34);
      brow.rotation.z = s * -0.2;
      group.add(brow);
    }

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), white);
    knot.position.set(0, 3.0, -0.05);
    group.add(knot);

    // Sheathed practice sword at the hip.
    const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.5, 6), mat.timberDark);
    sheath.rotation.x = Math.PI / 2;
    sheath.rotation.z = 0.15;
    sheath.position.set(-0.56, 1.1, -0.1);
    group.add(sheath);

    group.traverse((m) => {
      if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; }
    });
  }

  // ============================================================
  // PER-FRAME
  // ============================================================

  function update(delta, elapsed) {
    // Lantern flame flicker.
    mat.glow.emissiveIntensity =
      4 + Math.sin(elapsed * 7) * 0.15 + Math.sin(elapsed * 13.3) * 0.1;
    mat.rune.emissiveIntensity = 1.5 + Math.sin(elapsed * 2.2) * 0.5;
    runeRing.material.opacity = 0.65 + Math.sin(elapsed * 2.2) * 0.2;

    banners.forEach((b) => {
      b.pivot.rotation.z = Math.sin(elapsed * 1.4 + b.phase) * 0.06;
      b.pivot.rotation.x = Math.sin(elapsed * 1.1 + b.phase * 2) * 0.05;
    });

    const p = petalGeo.attributes.position;
    for (let i = 0; i < PETALS; i++) {
      let y = p.array[i * 3 + 1] - delta * (0.35 + (i % 5) * 0.05);
      if (y < 0.1) {
        y = 5.2;
        p.array[i * 3] = treeX + (Math.random() - 0.5) * 3;
        p.array[i * 3 + 2] = treeZ + (Math.random() - 0.5) * 3;
      }
      p.array[i * 3 + 1] = y;
      p.array[i * 3] += Math.sin(elapsed * 0.8 + petalSeed[i]) * delta * 0.4;
    }
    p.needsUpdate = true;
  }

  // ============================================================
  // WHAT main.js NEEDS
  // ============================================================

  const layout = {
    trainer: { ...W(2.3, 0.6), rot: -Math.PI / 3 },
    dummy: W(DUMMY_L.x, DUMMY_L.z),
    stone: W(STONE_L.x, STONE_L.z),
    brace: W(BRACE_L.x, BRACE_L.z),
    gate: W(-HX, GATE_Z),
    house: W(0, HALL_Z),
    // Axis-aligned bounds of the whole compound (for tests / minimap).
    bounds: { minX: CX - HX, maxX: CX + HX, minZ: CZ + Z_N, maxZ: CZ + Z_S }
  };

  return { layout, adornMaster, update, root };
}
