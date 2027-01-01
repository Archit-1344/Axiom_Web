import * as THREE from 'three';
import { buildVillager, animateFace } from './characters.js';
import { poseActor } from './rig.js';
import { kit, point, cedar, stone, ink, brass, slate, vermilion, stoneMaps } from './architecture.js';
import { altarZ, buildCathedral } from './cathedral.js';
import { buildValley, extent, places } from './valley.js';
import { buildWillowmere } from './willowmere.js';
import { farmLife } from './farmLife.js';
import { createValleyMap } from './valleyMap.js';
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
  k.cube(stone, 0, -0.25, -5, 22, 0.44, 28);
  for (let x = -7; x <= 7; x++) {
    for (let j = 0; j < 19; j++) {
      k.cube(stone, x * 1.44, -0.08, 7 - j * 1.44, 1.424, 0.16, 1.425, 0,
        (j * 7 + x * x) % 5 ? 0xdbccc0 : 0xada899);
    }
  }
  k.cube(cedar,0,5.29,9,22,0.6,1.25);
  for (const s of [-1,1]) {
    k.cube(plaster,s*7,2.55,9,7,5.1,1);
    block(s*7,9,7,1,5);
    block(s*12,-5,4,28,9);
    // Two dormitory wings with open galleries and tiled sloping roofs.
    k.cube(plaster, s * 12, 4.55, -5, 4, 9.1, 28);
    k.cube(slate, s * 11.5, 9.65, -5, 6.8, 0.35, 29, [0,0,s * 0.31]);
    k.cube(slate, s * 8.22, 4.96, -5, 4.25, 0.25, 28, [0,0,s * 0.31]);
    k.cube(cedar, s * 6.5, 4.09, -5, 0.44, 0.42, 28);
    for (let j = 0; j < 7; j++) {
      const z = 7 - j * 4;
      k.pole(stone, s * 6.5, 2.04, z, 0.28, 4.08);
      block(s * 6.5, z, 0.7, 0.7, 4);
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

// Short, unobstructed patrols leave the main crossroads free.
const residents = [
  ['Mara · Baker',106,-50,0x9b5239,0xd6b47d,'healer',1.02,0.91,'basket',2,
    'That lamb followed my flour cart home. Look at the wool on the well. Tell Oren I’ll bring her back before dusk.'],
  ['Oren · Shepherd',174,-48,0x4c6453,0xc5a76a,'elder',0.98,1.01,'staff',2,
    'The small one slips between the rails whenever she hears a cart. If you see her, try the village well.'],
  ['Perrin · Miller',116,-108,0x606877,0xcdac76,'guide',1.07,0.98,'apron',1.7,
    'Two fewer loaves for the orphanage tomorrow. Strange thing is, they sent the order before the seals arrived.'],
  ['Linn · Orchard keeper',109,12,0x6f8448,0xeab675,'healer',0.96,0.94,'basket',1.6,
    'The hens get every apple that falls. I keep the good ones for the children at the orphanage.'],
  ['Idris · Smith',162,5,0x3d5264,0xb27a46,'guide',1.16,1.06,'hammer',0,
    'I made those clasps at the Church’s request. Each one fits a different seal. No one would tell me what they lock.'],
  ['Nel · Weaver',119,-53,0x764252,0xd79c69,'healer',1.03,1,'apron',2.8,
    'West takes you back through the church. The road south of the orchard loops round to the smithy.'],
  ['Tobin · Carter',85,-51,0x8a6945,0x476956,'guide',1.08,0.96,'basket',3,
    'Take the road past the mill if you want to see the flock. You can walk all the way round to the orchard.']
];
export function createPrologue(scene) {
  const root = new THREE.Group();
  root.name = 'AXIOM Orphanage and Church';
  root.position.z = origin;
  scene.add(root);
  const k = kit(root), colliders = [], sights = [], obstacles = [];
  function block(x,z,w,d,h=1.2) {
    const bounds={ minX:x-w/2,maxX:x+w/2,minZ:origin+z-d/2,maxZ:origin+z+d/2 };
    colliders.push(bounds);
    if (h>=2) obstacles.push(new THREE.Box3(
      point(bounds.minX,-5,bounds.minZ),point(bounds.maxX,h,bounds.maxZ)));
  }
  function inspect(x,z,name,lines) {
    sights.push({name,lines,x,z});
  }
  const height=buildValley(root,block);
  cloister(k,block);
  buildCathedral(root,k,block,glass,inspect);
  k.finish();
  const turnMill=buildWillowmere(root,block,inspect);
  const animals=farmLife(root,height);
  const map=createValleyMap();
  const seals = glass.map((mat,i) => {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.51), mat.clone());
    mesh.position.set((i - 1) * 3.7, 2.8, altarZ);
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
  const patrols = new Map();
  for (const [name,x,z,robe,accent,portrait,build,scale,prop,radius,line] of residents) {
    const target=actor({name,robe,accent,portrait,build,scale,prop,
      apron:prop==='apron'||prop==='hammer',cap:prop==='apron',hat:prop==='basket'},x,z);
    target.position.y=height(x,z);
    patrols.set(target,{x,z,radius,phase:actors.length});
    sights.push({name,lines:[line],target});
  }
  const steps = [
    { name: 'MAX', task: 'Find Max by the breakfast tables.', target: max,
      lines: ['You saved me the last bun. I thought the Sisters would catch you.',
        'We’ve shared a room here since we were little. Think we can talk the Church into sending us to the same village?',
        'Sister is waiting under the arch. Come on.'] },
    { name: 'SISTER', task: 'Meet Sister at the church doors.', target: sister,
      lines: ['I used to count your muddy footprints all the way down this aisle. Today you walk it for the last time.',
        'Three villages have sent their seals to AXIOM. Stand before them. One will answer for each of you.'] },
    { name: 'THE SELECTION', task: 'Reach the seals. The east aisle leads to Willowmere.', x: 0, z: altarZ+3,
      lines: ['The second seal burns amber. Max steps forward.',
        '“Max, the second village has chosen you. You will train there to defend its people against monsters.”',
        'The first seal shines blue. Its light pools at your feet.',
        '“Shenlong Peak has chosen you. Go to Ryujin, the Dragon Emperor.”'] },
    { name: 'MAX', task: 'Say goodbye to Max beside the seals.', target: max,
      lines: ['Different roads, then. Here. Half a bun for the climb.',
        'Write to me when you reach the peak. I want to know what a dragon looks like.'] }
  ];
  let stage = 0;
  let speaker=null;
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  function nearby(p) {
    let best=null, distance=3.95;
    for (const candidate of [steps[stage],...sights]) {
      const t=candidate.target?.position ?? candidate;
      const d=Math.hypot(p.x-t.x,p.z-origin-t.z);
      if (d>=distance) continue;
      ray.origin.set(p.x,p.y+1.6,p.z);
      ray.direction.set(t.x-p.x,0,origin+t.z-p.z).normalize();
      if (obstacles.some(box=>ray.intersectBox(box,hit) && ray.origin.distanceTo(hit)<d)) continue;
      best=candidate;
      distance=d;
    }
    return best;
  }
  function converse(p,startStory,onAdvance) {
    if (map.open) {
      map.toggle();
      return;
    }
    const choice=nearby(p);
    if (!choice) return;
    speaker=choice;
    startStory(choice.name,choice.lines,()=>{
      speaker=null;
      if (choice!==steps[stage]) return;
      stage++;
      if (stage===2) {
        max.position.set(-1.85,0,altarZ+3);
        max.rotation.y=0.56;
      }
      onAdvance(steps[stage]);
    });
  }
  function frameResident(player, target, desired) {
    const resident=speaker?.target;
    if (!patrols.has(resident)) return;
    const pos=resident.position;
    const dx=player.x-pos.x, dz=player.z-origin-pos.z;
    const distance=Math.max(Math.hypot(dx,dz),0.01);
    const ux=dx/distance, uz=dz/distance;
    target.set(pos.x,pos.y+resident.scale.y*2.1,pos.z+origin);
    // Look past the player's shoulder from the side with more free space.
    for (const side of [1,-1]) {
      desired.set(pos.x+ux*3.2+uz*side*1.85,target.y+0.22,
        origin+pos.z+uz*3.2-ux*side*1.85);
      ray.origin.copy(target);
      ray.direction.subVectors(desired,target).normalize();
      if (!obstacles.some(box=>ray.intersectBox(box,hit) && target.distanceTo(hit)<3.8)) break;
    }
  }
  function constrainCamera(camera,target) {
    ray.origin.copy(target);
    ray.direction.subVectors(camera.position,target).normalize();
    let d=camera.position.distanceTo(target);
    for (const box of obstacles) {
      if (ray.intersectBox(box,hit)) d=Math.min(d,Math.max(0.24,target.distanceTo(hit)-0.22));
    }
    ray.at(d,camera.position);
    const c=camera.position;
    c.y=Math.max(c.y,height(c.x,c.z-origin)+0.55);
  }
  function district(p) {
    const x=p.x,z=p.z-origin;
    if (Math.abs(x)<18.5 && z<-18 && z>-79) {
      if (x<-10) return 'AXIOM ARCHIVES';
      if (x>10 && Math.abs(z+49)>6) return 'VOTIVE CHAPEL';
      return 'CHURCH OF AXIOM';
    }
    if (Math.abs(x)<15 && z>=-18 && z<10) return 'AXIOM ORPHANAGE';
    for (const [label,px,pz] of places.slice(2)) {
      if (Math.hypot(px-x,pz-z)<18) return 'WILLOWMERE · '+label.toUpperCase();
    }
    return x>78?'WILLOWMERE':'THE VALLEY ROAD';
  }
  function update(p, dt, time, yaw, line) {
    p.x = THREE.MathUtils.clamp(p.x,extent.west,extent.east);
    p.z = THREE.MathUtils.clamp(p.z,origin+extent.north,origin+extent.south);
    const localZ=p.z-origin;
    const indoor=Math.abs(p.x)<18 && localZ<-18 && localZ>-79;
    const court=Math.abs(p.x)<10 && localZ>=-18 && localZ<9;
    p.y=indoor||court?0:height(p.x,localZ);
    turnMill(time);
    animals(time,dt,p.x,localZ);
    map.draw(p.x,localZ,yaw,steps[stage].target?.position ?? steps[stage]);
    for (const [i, actor] of actors.entries()) {
      const route=patrols.get(actor);
      actor.visible=Math.hypot(actor.position.x-p.x,actor.position.z-localZ)<62;
      if (!actor.visible) continue;
      let travel=0;
      const talking=speaker?.target===actor;
      if (route) {
        const pos=actor.position;
        if (Math.hypot(p.x-pos.x,localZ-pos.z)<4.4 || talking) {
          actor.rotation.y=Math.atan2(p.x-pos.x,localZ-pos.z);
        } else if (route.radius) {
          route.phase+=dt*0.52;
          const nextX=route.x+route.radius*Math.sin(route.phase);
          const dx=THREE.MathUtils.clamp(nextX-pos.x,-dt*1.5,dt*1.5);
          pos.x+=dx;
          pos.y=height(pos.x,pos.z);
          travel=Math.abs(dx);
          actor.rotation.y=THREE.MathUtils.damp(actor.rotation.y,Math.sign(dx)*Math.PI/2,6,dt);
        }
      }
      const dx = p.x - actor.position.x, dz = p.z - origin - actor.position.z;
      const dist = Math.hypot(dx,dz);
      if (dist < 0.95) {
        const a = Math.atan2(dx,dz);
        p.x = actor.position.x + Math.sin(a) * 0.95;
        p.z = origin + actor.position.z + Math.cos(a) * 0.95;
      }
      poseActor(actor,time+i,dt,travel);
      animateFace(actor,time,talking);
    }
    for (const [i, mesh] of seals.entries()) {
      mesh.rotation.y = time + i;
      mesh.position.y = 2.8 + Math.sin(time * 1.8 + i) * 0.13;
      const chosen = speaker===steps[2] ? (line<2?1:0) : stage===3 ? 0 : -1;
      mesh.material.emissiveIntensity = i === chosen ? 4 : 1.2;
    }
  }
  return { start:point(0,0,origin+1.8), origin, colliders, nearby, converse, update, district, frameResident, constrainCamera,
    get mapOpen() { return map.open; },
    toggleMap:map.toggle, remove:()=>{map.remove();scene.remove(root);},get step(){return steps[stage];} };
}
