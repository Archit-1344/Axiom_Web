import * as THREE from 'three';

// The exported rig has independent thigh and shin controls. Bake a walking
// cycle from the relaxed first pose of the draw clip in their native spaces.
const stride = 0.88;
const axis = new THREE.Vector3(1, 0, 0);

function walkClip(pose) {
  const frames = 32;
  const times = Float32Array.from({ length: frames + 1 }, (_, i) => i / frames);
  const tracks = pose.tracks.map(track => {
    const width = track.getValueSize();
    const values = new Float32Array(times.length * width);
    const start = track.values.subarray(0, width);
    for (let i = 0; i <= frames; i++) values.set(start, i * width);
    return new track.constructor(track.name, times, values);
  });
  const controls = new Map(tracks.map(track => [track.name, track.values]));
  const rotation = new THREE.Quaternion();
  const base = new THREE.Quaternion();
  for (let frame = 0; frame <= frames; frame++) {
    const t = times[frame];
    const dip = 0.012 + 0.043 * Math.cos(2 * Math.PI * t) ** 2;
    const sway = 0.022 * Math.sin(2 * Math.PI * t);
    function offset(name, dx, dy, dz) {
      const data = controls.get(name + '.position');
      data[frame * 3] += dx;
      data[frame * 3 + 1] += dy;
      data[frame * 3 + 2] += dz;
    }
    function turn(name, angle) {
      const data = controls.get(name + '.quaternion');
      base.fromArray(data, frame * 4);
      rotation.setFromAxisAngle(axis, angle).multiply(base).toArray(data, frame * 4);
    }
    for (const name of ['rootx', 'spine_01x', 'spine_02x', 'spine_03x', 'headx']) {
      offset(name, sway, -dip, 0);
    }
    for (const side of ['l', 'r']) {
      const phase = (t + (side === 'l' ? 0 : 0.5)) % 1;
      const swing = Math.max(0, 2 * phase - 1);
      const lift = 0.09 * Math.sin(Math.PI * swing) ** 2;
      const travel = stride * (0.25 - phase + THREE.MathUtils.smoothstep(swing, 0, 1));
      // Split the hip-to-ankle vector and bend the knee forward. The root
      // faces down its local Y axis, so its foot and twist offsets are inverted.
      const reach = 0.493 - dip - lift;
      const length = Math.hypot(reach, travel);
      const bend = Math.sqrt(Math.max(0, 0.25 ** 2 - (length / 2) ** 2));
      const kneeZ = travel / 2 + bend * reach / length;
      const kneeDrop = reach / 2 - bend * travel / length;
      const thighAngle = Math.atan2(kneeZ, kneeDrop) - 0.18;
      const shinAngle = Math.atan2(travel - kneeZ, reach - kneeDrop) + 0.2;
      offset('foot' + side, -sway, -dip - lift, -travel);
      offset('leg_stretch' + side, sway / 2, 0.25 - dip - kneeDrop, kneeZ - 0.05);
      offset('thigh_stretch' + side, sway * 0.75, (0.25 - kneeDrop) / 2 - dip, (kneeZ - 0.05) / 2);
      turn('thigh_twist' + side, -thighAngle);
      turn('thigh_stretch' + side, -thighAngle);
      turn('leg_stretch' + side, -shinAngle);
      turn('foot' + side, -lift * 2);
      offset('arm_stretch' + side, sway, -dip, -travel * 0.16);
      offset('forearm_stretch' + side, sway, -dip, -travel * 0.35);
      offset('hand' + side, 0, lift * 0.12, -travel * 0.55);
      turn('arm_stretch' + side, travel * 1.5);
      turn('forearm_stretch' + side, travel * 1.2);
    }
  }
  return new THREE.AnimationClip('Walk', 1, tracks);
}

export function createLocomotion(character, clips) {
  const mixer = new THREE.AnimationMixer(character);
  const draw = clips.find(clip => /draw/i.test(clip.name));
  const run = clips.find(clip => /run/i.test(clip.name));
  const idle = mixer.clipAction(draw).play();
  idle.paused = true;
  const walking = mixer.clipAction(walkClip(draw)).play();
  const running = mixer.clipAction(run).play();
  let motion = 0, sprint = 0, phase = 0;
  return (delta, distance) => {
    const speed = delta > 0 ? distance / delta : 0;
    motion = THREE.MathUtils.damp(motion, speed > 0.05 ? 1 : 0, 18, delta);
    const runBlend = THREE.MathUtils.smoothstep(speed, 2, 4);
    if (speed > 0.05) sprint = THREE.MathUtils.damp(sprint, runBlend, 15, delta);
    const cycleLength = THREE.MathUtils.lerp(stride * character.scale.x, 8 * run.duration, runBlend);
    phase = (phase + distance / cycleLength) % 1;
    idle.setEffectiveWeight(1 - motion);
    walking.setEffectiveWeight(motion * (1 - sprint));
    running.setEffectiveWeight(motion * sprint);
    walking.time = phase;
    running.time = phase * run.duration;
    mixer.update(0);
  };
}
