import * as THREE from 'three';

// ============================================================
// AXIOM — THE DOMINO PROTOCOL (DRAGON RESONANCE)
//
// One sword hit -> resonance -> either a CHAIN REACTION (enemies
// clustered) or a FOCUSED RESONANCE (enemy isolated).
//
//   CHAIN    : arcs to nearby enemies (max N jumps), staggers them,
//              grants bonus XP on kills, raises CORRUPTION, which
//              makes every surviving enemy faster / harder-hitting.
//   FOCUSED  : big single-target hit, grants SPIRIT. Full SPIRIT
//              unlocks a timed DRAGON BLESSING (player damage bonus).
//
// This module owns its own HUD, toasts and pooled visual effects.
// It talks to the game only through the callbacks passed in.
// ============================================================

export const DOMINO_DEFAULTS = Object.freeze({
  // Chain reaction
  chainRadius: 7,
  maxJumps: 3,
  jumpDamageFactors: [0.6, 0.5, 0.4],
  chainStaggerTime: 0.8,
  chainKnockbackSpeed: 14,
  chainKillXP: 10,
  chainKillXPPerStage: 5,

  // Corruption (world state that makes enemies more aggressive)
  corruptionPerChain: 7,
  corruptionPerJump: 3,
  corruptionMax: 100,
  corruptionStages: [0, 15, 35, 60],
  enemySpeedMultipliers: [1, 1.1, 1.2, 1.35],
  enemyDamageMultipliers: [1, 1.15, 1.3, 1.5],
  recoveryCorruptionKept: 0.5,

  // Focused resonance (player progression)
  focusedDamageMultiplier: 1.6,
  focusedSpirit: 20,
  focusedKillSpirit: 15,
  focusedKillXP: 15,
  spiritMax: 100,

  // Dragon Blessing
  blessingDuration: 12,
  blessingDamageMultiplier: 1.5
});

const FX_SLOTS = 8;
const ARC_SLOTS = 4;
const FX_PARTICLES = 28;
const ARC_SEGMENTS = 12;
const MAX_TOASTS = 4;
const TAU = Math.PI * 2;

const DOMINO_CSS = `
  #dominoHUD {
    position: absolute;
    left: 30px;
    bottom: 172px;
    width: 190px;
    color: #f1dfbd;
    font-family: Inter, sans-serif;
    font-size: 11px;
    letter-spacing: 2px;
    z-index: 15;
    pointer-events: none;
  }
  #dominoHUD .dm-row {
    display: flex;
    justify-content: space-between;
    margin: 8px 0 4px;
  }
  #dominoHUD .dm-bar {
    height: 8px;
    background: rgba(0, 0, 0, 0.7);
    border: 1px solid #927c5c;
    overflow: hidden;
  }
  #dominoHUD .dm-fill {
    height: 100%;
    width: 0%;
    transition: width 0.2s;
  }
  #dmSpiritFill { background: linear-gradient(90deg, #c9892f, #ffd76a); }
  #dmCorruptFill { background: linear-gradient(90deg, #6b2f8f, #c2305e); }
  #dmBlessingFill { background: linear-gradient(90deg, #ffb347, #fff0a8); transition: none; }
  #dmBlessing { display: none; }
  #dmBlessing.active { display: block; animation: dmPulse 1s ease-in-out infinite; }

  #dominoToasts {
    position: absolute;
    top: 24%;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    z-index: 26;
    pointer-events: none;
  }
  .dm-toast {
    font-family: Georgia, serif;
    font-size: 20px;
    letter-spacing: 4px;
    white-space: nowrap;
    text-shadow: 0 2px 10px #000;
    opacity: 0;
    animation: dmToast 1.6s ease-out forwards;
  }
  .dm-resonance { color: #cfe9ff; font-size: 15px; }
  .dm-chain { color: #8fe3ff; }
  .dm-focused { color: #ffd37a; }
  .dm-corruption { color: #d86bff; font-size: 17px; }
  .dm-blessing { color: #fff1a8; font-size: 26px; }
  .dm-xp { color: #9fe7a6; font-size: 14px; }

  @keyframes dmToast {
    0%   { opacity: 0; transform: translateY(8px) scale(0.9); }
    12%  { opacity: 1; transform: translateY(0) scale(1.06); }
    25%  { transform: scale(1); }
    75%  { opacity: 1; }
    100% { opacity: 0; transform: translateY(-10px); }
  }
  @keyframes dmPulse { 50% { filter: brightness(1.45); } }
`;

/**
 * @param {object} options
 * @param {THREE.Scene} options.scene
 * @param {HTMLElement} [options.root]            element that receives the HUD
 * @param {() => THREE.Object3D} options.getPlayer
 * @param {() => Array} options.getEnemies        enemy-like objects: { model, health, maxHealth, defeated }
 * @param {(enemy, amount:number) => boolean} options.dealDamage  applies damage + defeat handling; returns true if it killed
 * @param {(amount:number) => void} options.addXP
 * @param {object} [options.config]               overrides for DOMINO_DEFAULTS
 */
export function createDominoProtocol(options) {
  const { scene, getPlayer, getEnemies, dealDamage, addXP } = options;
  const root = options.root || document.body;
  const cfg = { ...DOMINO_DEFAULTS, ...(options.config || {}) };

  let corruption = 0;
  let spirit = 0;
  let blessingTime = 0;
  let resolving = false;
  let disposed = false;
  let clock = 0;

  // enemy.model -> { model, stagger, kx, kz }
  const states = new Map();
  const toasts = [];

  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();

  // ----------------------------------------------------------
  // Helpers
  // ----------------------------------------------------------

  const isAlive = (enemy) =>
    !!enemy && !!enemy.model && !enemy.defeated && enemy.health > 0;

  const flatDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function centerOf(enemy, out) {
    const model = enemy.model;
    const scale = model.scale.x || 1;
    return out.set(
      model.position.x,
      model.position.y + 1.2 * scale,
      model.position.z
    );
  }

  function getStage() {
    let stage = 0;
    for (let i = 1; i < cfg.corruptionStages.length; i++) {
      if (corruption >= cfg.corruptionStages[i]) stage = i;
    }
    return stage;
  }

  function findNext(from, visited) {
    let best = null;
    let bestDistance = cfg.chainRadius;

    for (const enemy of getEnemies()) {
      if (visited.has(enemy) || !isAlive(enemy)) continue;

      const distance = flatDistance(from.model.position, enemy.model.position);

      if (distance <= bestDistance) {
        bestDistance = distance;
        best = enemy;
      }
    }

    return best;
  }

  // ----------------------------------------------------------
  // HUD + toasts
  // ----------------------------------------------------------

  const styleEl = document.createElement('style');
  styleEl.id = 'dominoStyle';
  styleEl.textContent = DOMINO_CSS;
  document.head.appendChild(styleEl);

  const hud = document.createElement('div');
  hud.id = 'dominoHUD';
  hud.innerHTML = `
    <div class="dm-row"><span>RESONANCE</span><span data-ui="spiritVal">0/${cfg.spiritMax}</span></div>
    <div class="dm-bar"><div id="dmSpiritFill" class="dm-fill" data-ui="spiritFill"></div></div>
    <div class="dm-row"><span>CORRUPTION</span><span data-ui="corruptVal">LV 0</span></div>
    <div class="dm-bar"><div id="dmCorruptFill" class="dm-fill" data-ui="corruptFill"></div></div>
    <div id="dmBlessing" data-ui="blessing">
      <div class="dm-row"><span>DRAGON BLESSING</span><span data-ui="blessingVal"></span></div>
      <div class="dm-bar"><div id="dmBlessingFill" class="dm-fill" data-ui="blessingFill"></div></div>
    </div>
  `;

  const toastBox = document.createElement('div');
  toastBox.id = 'dominoToasts';

  root.append(hud, toastBox);

  const ui = {};
  hud.querySelectorAll('[data-ui]').forEach((el) => {
    ui[el.dataset.ui] = el;
  });

  const lastUi = {};

  function setText(key, text) {
    if (lastUi[key] === text) return;
    lastUi[key] = text;
    ui[key].textContent = text;
  }

  function setWidth(key, percent) {
    const value = `${Math.max(0, Math.min(100, percent)).toFixed(1)}%`;
    if (lastUi[key] === value) return;
    lastUi[key] = value;
    ui[key].style.width = value;
  }

  function refreshHud() {
    const blessed = blessingTime > 0;

    setText(
      'spiritVal',
      blessed ? 'BLESSED' : `${Math.floor(spirit)}/${cfg.spiritMax}`
    );
    setWidth('spiritFill', (spirit / cfg.spiritMax) * 100);

    setText('corruptVal', `LV ${getStage()}/${cfg.corruptionStages.length - 1}`);
    setWidth('corruptFill', (corruption / cfg.corruptionMax) * 100);

    ui.blessing.classList.toggle('active', blessed);

    if (blessed) {
      setText('blessingVal', `${blessingTime.toFixed(1)}s`);
      setWidth('blessingFill', (blessingTime / cfg.blessingDuration) * 100);
    }
  }

  function removeToast(index) {
    const [toast] = toasts.splice(index, 1);
    if (toast) toast.el.remove();
  }

  function notify(text, kind = 'resonance', duration = 1.6) {
    for (let i = toasts.length - 1; i >= 0; i--) {
      if (toasts[i].text === text) removeToast(i);
    }

    while (toasts.length >= MAX_TOASTS) removeToast(0);

    const el = document.createElement('div');
    el.className = `dm-toast dm-${kind}`;
    el.textContent = text;
    el.style.animationDuration = `${duration}s`;
    toastBox.appendChild(el);

    toasts.push({ el, text, time: duration });
  }

  function clearToasts() {
    while (toasts.length) removeToast(0);
  }

  // ----------------------------------------------------------
  // Pooled visual effects (allocated once, reused)
  // ----------------------------------------------------------

  const flashGeometry = new THREE.SphereGeometry(1.1, 12, 10);
  const ringGeometry = new THREE.RingGeometry(0.85, 1, 32).rotateX(-Math.PI / 2);

  function makeFxSlot() {
    const positions = new Float32Array(FX_PARTICLES * 3);
    const seeds = new Float32Array(FX_PARTICLES * 2);

    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const pointsMaterial = new THREE.PointsMaterial({
      size: 0.17,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const points = new THREE.Points(geometry, pointsMaterial);
    points.frustumCulled = false;

    const flashMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const flash = new THREE.Mesh(flashGeometry, flashMaterial);
    flash.position.y = 1.2;

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffc65a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.y = 0.08;

    const group = new THREE.Group();
    group.visible = false;
    group.add(points, flash, ring);
    scene.add(group);

    return {
      group, points, geometry, positions, seeds, pointsMaterial,
      flash, flashMaterial, ring, ringMaterial,
      active: false, time: 0, duration: 1, enemy: null, kind: 'chain'
    };
  }

  function makeArcSlot() {
    const positions = new Float32Array(ARC_SEGMENTS * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.LineBasicMaterial({
      color: 0xa8ecff,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const line = new THREE.Line(geometry, material);
    line.frustumCulled = false;
    line.visible = false;
    scene.add(line);

    return {
      line, geometry, positions, material,
      active: false, time: 0, duration: 0.5, from: null, to: null
    };
  }

  const fxSlots = Array.from({ length: FX_SLOTS }, makeFxSlot);
  const arcSlots = Array.from({ length: ARC_SLOTS }, makeArcSlot);

  // Dragon Blessing aura around the player.
  const auraMaterial = new THREE.MeshBasicMaterial({
    color: 0xffcf6a,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.15, 40).rotateX(-Math.PI / 2),
    auraMaterial
  );
  aura.visible = false;
  scene.add(aura);

  function releaseFx(slot) {
    slot.active = false;
    slot.enemy = null;
    slot.group.visible = false;
  }

  function releaseArc(slot) {
    slot.active = false;
    slot.from = null;
    slot.to = null;
    slot.line.visible = false;
  }

  function spawnFx(enemy, kind) {
    let slot = fxSlots.find((s) => !s.active);

    if (!slot) {
      // Pool exhausted: recycle the effect that is closest to finishing.
      slot = fxSlots.reduce((a, b) =>
        a.time / a.duration > b.time / b.duration ? a : b
      );
    }

    const focused = kind === 'focused';

    slot.active = true;
    slot.enemy = enemy;
    slot.kind = kind;
    slot.time = 0;
    slot.duration = focused ? 1.1 : 0.9;
    slot.pointsMaterial.color.setHex(focused ? 0xffa83d : 0x7fdcff);
    slot.flashMaterial.color.setHex(focused ? 0xffe2a0 : 0xbdf0ff);
    slot.ring.visible = focused;
    slot.group.visible = true;
  }

  function spawnArc(from, to) {
    let slot = arcSlots.find((s) => !s.active);

    if (!slot) {
      slot = arcSlots.reduce((a, b) =>
        a.time / a.duration > b.time / b.duration ? a : b
      );
    }

    slot.active = true;
    slot.from = from;
    slot.to = to;
    slot.time = 0;
    slot.line.visible = true;
  }

  function updateFx(slot, delta) {
    slot.time += delta;
    const p = slot.time / slot.duration;

    if (p >= 1 || !slot.enemy) {
      releaseFx(slot);
      return;
    }

    const model = slot.enemy.model;
    slot.group.position.copy(model.position);
    slot.group.scale.setScalar(model.scale.x || 1);

    const focused = slot.kind === 'focused';
    const { positions, seeds } = slot;

    for (let i = 0; i < FX_PARTICLES; i++) {
      const direction = i % 2 ? 1 : -1;
      const angle =
        seeds[i * 2] * TAU + slot.time * (focused ? 5 : 3) * direction;

      // Focused: particles converge on the target. Chain: they burst outward.
      const radius = focused ? 1.7 * (1 - p) + 0.25 : 0.4 + 1.5 * p;
      const height =
        (seeds[i * 2 + 1] * 2.4 + slot.time * (focused ? 2.2 : 1.2)) % 2.4;

      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = height;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }

    slot.geometry.attributes.position.needsUpdate = true;
    slot.pointsMaterial.opacity = 1 - p * p;

    const flash = Math.max(0, 1 - slot.time / 0.28);
    slot.flash.visible = flash > 0;
    slot.flashMaterial.opacity = 0.75 * flash;
    slot.flash.scale.setScalar(1 + 0.5 * (1 - flash));

    if (focused) {
      slot.ring.scale.setScalar(0.6 + 2.4 * p);
      slot.ringMaterial.opacity = 0.85 * (1 - p);
    }
  }

  function updateArc(slot, delta) {
    slot.time += delta;
    const p = slot.time / slot.duration;

    if (p >= 1 || !slot.from || !slot.to) {
      releaseArc(slot);
      return;
    }

    centerOf(slot.from, tmpA);
    centerOf(slot.to, tmpB);

    const { positions } = slot;
    const last = ARC_SEGMENTS - 1;

    for (let k = 0; k < ARC_SEGMENTS; k++) {
      const u = k / last;
      const envelope =
        k === 0 || k === last ? 0 : Math.sin(Math.PI * u) * 0.45 * (1 - p * 0.5);

      positions[k * 3] =
        tmpA.x + (tmpB.x - tmpA.x) * u + (Math.random() - 0.5) * 2 * envelope;
      positions[k * 3 + 1] =
        tmpA.y + (tmpB.y - tmpA.y) * u + (Math.random() - 0.5) * 2 * envelope;
      positions[k * 3 + 2] =
        tmpA.z + (tmpB.z - tmpA.z) * u + (Math.random() - 0.5) * 2 * envelope;
    }

    slot.geometry.attributes.position.needsUpdate = true;
    slot.material.opacity = 1 - p;
  }

  function clearEffects() {
    fxSlots.forEach(releaseFx);
    arcSlots.forEach(releaseArc);
  }

  // ----------------------------------------------------------
  // Stagger / knockback (state is kept here, not on the enemy)
  // ----------------------------------------------------------

  function applyStagger(enemy, directionX, directionZ) {
    const length = Math.hypot(directionX, directionZ) || 1;
    const state = states.get(enemy.model) || {
      model: enemy.model, stagger: 0, kx: 0, kz: 0
    };

    state.stagger = cfg.chainStaggerTime + (options.extraStagger?.() ?? 0);
    state.kx = (directionX / length) * cfg.chainKnockbackSpeed;
    state.kz = (directionZ / length) * cfg.chainKnockbackSpeed;

    states.set(enemy.model, state);
  }

  function clearStates() {
    for (const state of states.values()) {
      state.model.rotation.z = 0;
    }
    states.clear();
  }

  function isStaggered(enemy) {
    const state = enemy && states.get(enemy.model);
    return !!state && state.stagger > 0;
  }

  // ----------------------------------------------------------
  // Resources
  // ----------------------------------------------------------

  function getEnemySpeedMultiplier() {
    return cfg.enemySpeedMultipliers[getStage()] || 1;
  }

  function getEnemyDamageMultiplier() {
    return cfg.enemyDamageMultipliers[getStage()] || 1;
  }

  function getPlayerDamageMultiplier() {
    return blessingTime > 0 ? cfg.blessingDamageMultiplier : 1;
  }

  function addCorruption(amount) {
    const before = getStage();
    corruption = Math.min(cfg.corruptionMax, corruption + amount);
    const after = getStage();

    notify('CORRUPTION INCREASED', 'corruption');

    if (after > before) {
      notify(`CORRUPTION LEVEL ${after} — ENEMIES GROW AGGRESSIVE`, 'corruption', 2.2);
    }
  }

  function addSpirit(amount) {
    // Spirit is paused while a blessing is running (no back-to-back blessings).
    if (blessingTime > 0) return;

    spirit = Math.min(cfg.spiritMax, spirit + amount);

    if (spirit >= cfg.spiritMax) {
      spirit = 0;
      blessingTime = cfg.blessingDuration;
      notify('DRAGON BLESSING UNLOCKED', 'blessing', 2.6);
    }
  }

  // ----------------------------------------------------------
  // The Domino Protocol
  // ----------------------------------------------------------

  function resolveFocused(target, damage) {
    const amount = Math.round(damage * cfg.focusedDamageMultiplier);

    spawnFx(target, 'focused');
    notify('FOCUSED RESONANCE', 'focused');

    const killed = dealDamage(target, amount);
    const duration=options.extraStagger?.() ?? 0;
    if(!killed && duration>0) states.set(target.model,{model:target.model,stagger:duration,kx:0,kz:0});

    let spiritGain = cfg.focusedSpirit;
    let xpBonus = 0;

    if (killed) {
      spiritGain += cfg.focusedKillSpirit;
      xpBonus = cfg.focusedKillXP;
      addXP(xpBonus);
      notify(`FOCUSED KILL +${xpBonus} XP`, 'xp');
    }

    addSpirit(spiritGain);

    return {
      mode: 'focused',
      hits: [{ enemy: target, damage: amount, killed }],
      xpBonus,
      spiritGain,
      corruptionGain: 0
    };
  }

  function resolveChain(target, damage, firstNeighbour) {
    const hits = [];
    const visited = new Set([target]);
    let killsInChain = 0;

    spawnFx(target, 'chain');
    notify('CHAIN REACTION', 'chain');

    const primaryDamage = Math.round(damage);
    const primaryKilled = dealDamage(target, primaryDamage);
    hits.push({ enemy: target, damage: primaryDamage, killed: primaryKilled });
    if (primaryKilled) killsInChain++;

    let current = target;
    let next = firstNeighbour;
    let jumps = 0;

    while (next && jumps < cfg.maxJumps) {
      visited.add(next);

      const factor =
        cfg.jumpDamageFactors[jumps] ??
        cfg.jumpDamageFactors[cfg.jumpDamageFactors.length - 1];
      const jumpDamage = Math.max(1, Math.round(damage * factor));

      spawnArc(current, next);
      spawnFx(next, 'chain');

      const killed = dealDamage(next, jumpDamage);
      hits.push({ enemy: next, damage: jumpDamage, killed });

      if (killed) {
        killsInChain++;
      } else {
        // Knock the secondary target away along the direction of the jump.
        applyStagger(
          next,
          next.model.position.x - current.model.position.x,
          next.model.position.z - current.model.position.z
        );
      }

      jumps++;
      current = next;
      next = jumps < cfg.maxJumps ? findNext(current, visited) : null;
    }

    const corruptionGain =
      cfg.corruptionPerChain + cfg.corruptionPerJump * jumps;

    addCorruption(corruptionGain);

    let xpBonus = 0;

    if (killsInChain > 0) {
      xpBonus =
        killsInChain *
        (cfg.chainKillXP + cfg.chainKillXPPerStage * getStage());
      addXP(xpBonus);
      notify(`CHAIN KILL +${xpBonus} XP`, 'xp');
    }

    return { mode: 'chain', hits, jumps, xpBonus, spiritGain: 0, corruptionGain };
  }

  /**
   * Call once per SUCCESSFUL sword hit. Never call it on a miss.
   * Returns a result object, or null if the hit was ignored.
   */
  function resolveHit(target, baseDamage) {
    if (disposed || resolving || !isAlive(target)) return null;

    resolving = true;

    try {
      const damage = baseDamage * getPlayerDamageMultiplier();

      notify('DRAGON RESONANCE', 'resonance', 1.2);

      // Decide the situation BEFORE any damage is dealt.
      const neighbour = findNext(target, new Set([target]));

      const result = neighbour
        ? resolveChain(target, damage, neighbour)
        : resolveFocused(target, damage);

      refreshHud();
      return result;
    } finally {
      resolving = false;
    }
  }

  // ----------------------------------------------------------
  // Per-frame update
  // ----------------------------------------------------------

  function update(delta) {
    if (disposed) return;

    clock += delta;

    // Dragon Blessing countdown.
    if (blessingTime > 0) {
      blessingTime = Math.max(0, blessingTime - delta);

      if (blessingTime === 0) {
        notify('DRAGON BLESSING FADED', 'resonance', 1.8);
      }
    }

    // Aura follows the player while blessed.
    const player = getPlayer();
    aura.visible = blessingTime > 0 && !!player;

    if (aura.visible) {
      aura.position.set(player.position.x, 0.1, player.position.z);
      aura.scale.setScalar(1.4 + 0.15 * Math.sin(clock * 6));
      auraMaterial.opacity =
        blessingTime < 3 ? 0.35 + 0.35 * Math.sin(clock * 18) : 0.75;
    }

    // Stagger + knockback.
    const decay = Math.exp(-7 * delta);

    for (const [model, state] of states) {
      model.position.x += state.kx * delta;
      model.position.z += state.kz * delta;
      state.kx *= decay;
      state.kz *= decay;

      state.stagger -= delta;
      model.rotation.z = 0.3 * Math.max(0, Math.min(1, state.stagger / 0.35));

      if (state.stagger <= 0) {
        model.rotation.z = 0;
        states.delete(model);
      }
    }

    for (const slot of fxSlots) if (slot.active) updateFx(slot, delta);
    for (const slot of arcSlots) if (slot.active) updateArc(slot, delta);

    for (let i = toasts.length - 1; i >= 0; i--) {
      toasts[i].time -= delta;
      if (toasts[i].time <= 0) removeToast(i);
    }

    refreshHud();
  }

  // ----------------------------------------------------------
  // Lifecycle hooks
  // ----------------------------------------------------------

  /** A new set of enemies is about to spawn: fresh corruption, no stale effects. */
  function resetForMission() {
    corruption = 0;
    clearStates();
    clearEffects();
    refreshHud();
  }

  function resetCorruption() {
    corruption = 0;
    refreshHud();
  }

  /** Player died and was teleported to the healer. */
  function onPlayerRecovered() {
    clearStates();
    clearEffects();

    if (corruption > 0) {
      corruption = Math.floor(corruption * cfg.recoveryCorruptionKept);
      notify('THE HEALER CLEANSES CORRUPTION', 'corruption', 2.2);
    }

    refreshHud();
  }

  function getStatus() {
    return {
      spirit,
      corruption,
      stage: getStage(),
      blessingTime,
      blessed: blessingTime > 0,
      enemySpeedMultiplier: getEnemySpeedMultiplier(),
      enemyDamageMultiplier: getEnemyDamageMultiplier(),
      playerDamageMultiplier: getPlayerDamageMultiplier(),
      activeEffects: fxSlots.filter((s) => s.active).length,
      activeArcs: arcSlots.filter((s) => s.active).length,
      staggeredEnemies: states.size,
      toasts: toasts.length
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;

    clearStates();
    clearToasts();

    for (const slot of fxSlots) {
      scene.remove(slot.group);
      slot.geometry.dispose();
      slot.pointsMaterial.dispose();
      slot.flashMaterial.dispose();
      slot.ringMaterial.dispose();
    }

    for (const slot of arcSlots) {
      scene.remove(slot.line);
      slot.geometry.dispose();
      slot.material.dispose();
    }

    scene.remove(aura);
    aura.geometry.dispose();
    auraMaterial.dispose();

    flashGeometry.dispose();
    ringGeometry.dispose();

    hud.remove();
    toastBox.remove();
    styleEl.remove();
  }

  refreshHud();

  return {
    resolveHit,
    update,
    isStaggered,
    getEnemySpeedMultiplier,
    getEnemyDamageMultiplier,
    getPlayerDamageMultiplier,
    resetForMission,
    resetCorruption,
    onPlayerRecovered,
    getStatus,
    dispose
  };
}
