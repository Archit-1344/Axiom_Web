import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const rigs = new WeakMap();
const { smoothstep, damp } = THREE.MathUtils;

// Body meshes are authored in the rest pose. Bind each panel to the nearest
// two joints in its own limb, so a sleeve cannot pick up a nearby hip weight.
export function bindActor(group, { head, arms, legs, grip, imp = false }) {
  const bones = [];
  function joint(name, parent, x, y, z) {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(x, y, z);
    parent.add(bone);
    bones.push(bone);
    return bone;
  }
  const height = imp ? 0.76 : 1.37;
  const pelvis = joint('Pelvis', group, 0, height, 0);
  const spine = joint('Spine', pelvis, 0, imp ? 0.27 : 0.24, 0);
  const chest = joint('ChestJoint', spine, 0, imp ? 0.36 : 0.33, 0);
  const neck = joint('Neck', chest, 0, imp ? 0.25 : 0.365, imp ? 0.12 : 0);
  const skull = joint('Head', neck, 0, imp ? 0.12 : 0.112, imp ? 0.09 : 0);

  const chains = [-1, 1].map((s, i) => {
    const side = i === 0 ? 'R' : 'L';
    const shoulder = joint('Shoulder.' + side, chest, s * (imp ? 0.401 : 0.313), imp ? 0.1 : 0.122, 0);
    const elbow = joint('Elbow.' + side, shoulder, s * (imp ? 0.26 : 0.08), imp ? -0.39 : -0.46, imp ? -0.056 : 0);
    const wrist = joint('Wrist.' + side, elbow, s * (imp ? -0.02 : 0.06), imp ? -0.419 : -0.361, imp ? 0.259 : 0.076);
    const hip = joint('Hip.' + side, pelvis, s * (imp ? 0.18 : 0.145), 0, 0);
    const knee = joint('Knee.' + side, hip, s * (imp ? 0.146 : 0), imp ? -0.264 : -0.62, imp ? 0.13 : 0.01);
    const ankle = joint('Ankle.' + side, knee, s * (imp ? 0.027 : 0), imp ? -0.25 : -0.64, imp ? -0.252 : -0.01);
    return { shoulder, elbow, wrist, hip, knee, ankle };
  });
  group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  skull.attach(head);
  if (grip) chains[1].wrist.attach(grip);
  const sets = new Map();
  function weightParts(parent, upper, middle, lower, middleY, lowerY, width) {
    const first = bones.indexOf(upper), second = bones.indexOf(middle), third = bones.indexOf(lower);
    for (const part of [...parent.children]) {
      if (!part.isMesh) continue;
      if (part.morphTargetInfluences) {
        chest.attach(part);
        continue;
      }
      const geometry = part.geometry.applyMatrix4(part.matrixWorld);
      const { position } = geometry.attributes;
      const indices = new THREE.Uint16BufferAttribute(new Uint16Array(position.count * 4), 4);
      const weights = new THREE.Float32BufferAttribute(new Float32Array(position.count * 4), 4);
      for (let j = 0; j < position.count; j++) {
        const y = position.getY(j);
        const upperWeight = smoothstep(y, middleY - width, middleY + width);
        const lowerWeight = 1 - smoothstep(y, lowerY - width, lowerY + width);
        indices.setXYZW(j, first, second, third, 0);
        weights.setXYZW(j, upperWeight, 1 - upperWeight - lowerWeight, lowerWeight, 0);
      }
      geometry.setAttribute('skinIndex', indices);
      geometry.setAttribute('skinWeight', weights);
      if (!sets.has(part.material)) sets.set(part.material, []);
      sets.get(part.material).push(geometry);
      parent.remove(part);
    }
  }
  weightParts(group, chest, spine, pelvis, imp ? 1.32 : 1.87, imp ? 1 : 1.58, 0.135);
  chains.forEach(({ shoulder, elbow, wrist, hip, knee, ankle }, i) => {
    weightParts(arms[i], shoulder, elbow, wrist, imp ? 1.1 : 1.602, imp ? 0.681 : 1.241, 0.091);
    weightParts(legs[i], hip, knee, ankle, imp ? 0.496 : 0.75, imp ? 0.246 : 0.11, 0.097);
    group.remove(arms[i], legs[i]);
  });
  for (const [material, parts] of sets) {
    const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts);
    const model = new THREE.SkinnedMesh(geometry, material);
    model.bind(skeleton, new THREE.Matrix4());
    model.castShadow = model.receiveShadow = true;
    geometry.computeBoundingSphere();
    model.boundingSphere = geometry.boundingSphere.clone();
    model.boundingSphere.radius += 0.6;
    group.add(model);
  }
  rigs.set(group, { pelvis, spine, chest, neck, chains, grip, imp, height, phase: 0, blend: 0 });
}

// Solve hip and knee angles for an ankle target in the sagittal plane.
// The rest pose already has a slight bend, which is included in the solve.
function plantFoot({ hip, knee, ankle }, travel, lift, drop) {
  const thigh = Math.hypot(knee.position.y, knee.position.z);
  const shin = Math.hypot(ankle.position.y, ankle.position.z);
  const upperRest = Math.atan2(knee.position.z, -knee.position.y);
  const lowerRest = Math.atan2(ankle.position.z, -ankle.position.y);
  const down = -knee.position.y - ankle.position.y - drop - lift;
  const forward = knee.position.z + ankle.position.z + travel;
  const cosKnee = (down * down + forward * forward - thigh * thigh - shin * shin) / (2 * thigh * shin);
  const flex = Math.acos(THREE.MathUtils.clamp(cosKnee, -1, 1));
  const aim = Math.atan2(forward, down);
  const bend = Math.atan2(shin * Math.sin(flex), thigh + shin * Math.cos(flex));
  hip.rotation.x = upperRest - aim - bend;
  knee.rotation.x = flex + lowerRest - upperRest;
  ankle.rotation.x = -hip.rotation.x - knee.rotation.x + 1.1 * lift;
}

// Distance drives the gait, so pausing at a waypoint or collision stops the feet.
export function poseActor(group, time, delta, distance = 0, hero = false) {
  const rig = rigs.get(group);
  const { pelvis, spine, chest, neck, chains, grip, imp, height } = rig;
  const speed = distance / Math.max(delta, 0.001);
  rig.run = damp(rig.run || 0, hero ? smoothstep(speed, 2.4, 5.6) : 0, 12, delta);
  const run = rig.run;
  const stepLength = imp ? 0.55 : 0.925 + run * 0.68;
  const stride = 2 * stepLength * (hero ? group.scale.z : group.scale.x);
  rig.phase = (rig.phase + distance / stride) % 1;
  rig.blend = damp(rig.blend, distance > 0.0001 ? 1 : 0, 11, delta);
  const move = rig.blend;
  const phase = rig.phase * Math.PI * 2;
  const breath = Math.sin(time * (imp ? 2.9 : 1.97));
  const sway = Math.sin(phase) * move;
  pelvis.position.x = 0.03 * sway + 0.009 * Math.sin(time * 0.9) * (1 - move);
  const drop = (imp ? 0.018 : 0.012 + 0.085 * Math.cos(phase) ** 2) * move;
  pelvis.position.y = height - drop - (hero ? 0.055 + 0.065 * run * move : 0);
  pelvis.rotation.y = 0.086 * Math.cos(phase) * move;
  spine.rotation.x = 0.017 * breath + 0.045 * move + 0.24 * run * move;
  spine.rotation.z = -0.024 * sway + 0.012 * Math.sin(time * 0.82);
  chest.rotation.y = -0.155 * Math.cos(phase) * move + 0.024 * Math.sin(time * 0.78);
  chest.scale.set(1 + 0.012 * breath, 1 + 0.014 * breath, 1 + 0.029 * breath);
  neck.rotation.x = -spine.rotation.x + 0.014 * breath;
  neck.rotation.y = -0.46 * chest.rotation.y;

  chains.forEach((chain, i) => {
    const { shoulder, elbow, wrist } = chain;
    const t = (rig.phase + i * 0.5) % 1;
    const swing = Math.max(0, 2 * t - 1);
    const lift = Math.sin(Math.PI * swing) ** 2;
    const travel = (0.25 - t + smoothstep(swing, 0, 1)) * 4;
    const armSwing = grip && i === 1 ? 0.07 : 0.39 + run * 0.32;
    shoulder.rotation.x = armSwing * travel * move + 0.04 + 0.026 * breath;
    shoulder.rotation.z = (i ? 1 : -1) * (0.015 * breath + 0.02 * move);
    elbow.rotation.x = -0.085 - run * 0.96 - 0.021 * breath - 0.15 * move * (1 + travel);
    if(elbow.userData.reading){
      shoulder.rotation.x=-0.37+0.035*breath;
      shoulder.rotation.z=-0.28;
      elbow.rotation.x=-1.59;
    }
    wrist.rotation.x = grip && i === 1 ? -shoulder.rotation.x - elbow.rotation.x : 0.04 * travel * move;
    if (hero) {
      // Short ground contact leaves both feet airborne between running steps.
      const stance = 0.5 - 0.225 * run;
      const flight = Math.max(0, (t - stance) / (1 - stance));
      const reach = stepLength * stance;
      const forward = reach - 2 * stepLength * (t - smoothstep(flight, 0, 1));
      const target = new THREE.Vector3(chain.hip.position.x, 0.11, forward * move);
      target.y += Math.sin(Math.PI * flight) ** 2 * (0.17 + run * 0.39) * move;
      group.localToWorld(target);
      if (t >= stance || !distance || !chain.anchor || chain.anchor.distanceTo(target) > 0.58) {
        chain.anchor = null;
      } else {
        target.copy(chain.anchor);
      }
      if (t < stance && distance && !chain.anchor) chain.anchor = target.clone();
      const local = pelvis.worldToLocal(target).sub(chain.hip.position);
      chain.hip.rotation.order = 'ZXY';
      chain.hip.rotation.z = Math.atan2(local.x, -local.y);
      plantFoot(chain, local.z, 0, 1.26 - Math.hypot(local.x, local.y));
      chain.ankle.rotation.z = -chain.hip.rotation.z;
      chain.ankle.rotation.x += flight * (1 - flight) * run * 2;
      return;
    }
    plantFoot(chain, travel * stepLength * 0.5 * move, lift * (imp ? 0.088 : 0.13) * move, drop);
  });
}
