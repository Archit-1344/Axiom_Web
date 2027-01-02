import { releaseReflections } from './market.js';
import * as THREE from 'three';
import { buildVillager, animateFace } from './characters.js';
import { poseActor } from './rig.js';
import { kit, point } from './architecture.js';
import { buildAbbey, stair, upperY, onStairs, churchFloor } from './abbey.js';
import { createErrands, homeNumbers, villageRoutes, schedule, travelTo } from './dailyLife.js';
import { altarZ, buildCathedral } from './cathedral.js';
import { buildValley, extent, places } from './valley.js';
import { buildWillowmere, homeAt } from './willowmere.js';
import { farmLife } from './farmLife.js';
import { createValleyMap } from './valleyMap.js';
import { regions } from './progression.js';
// Keep the cloister beyond the mountain camera's far plane. Both share the
// character controller, daylight, shadow map and depth postprocessing.
const origin = 650;
const glow = (color, intensity = 1.2) => new THREE.MeshStandardMaterial({
  color, emissive: color, emissiveIntensity: intensity, roughness: 0.24
});
const glass = [glow(0x17a4bb), glow(0xf39037), glow(0x9456bc)];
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
export function createPrologue(scene,climate,onReward) {
  const root = new THREE.Group();
  root.name = 'AXIOM Orphanage and Church';
  root.position.z = origin;
  scene.add(root);
  const k = kit(root), lower = [], upper = [], sights = [], obstacles = [];
  function floorBlock(list,floor) {
    return (x,z,w,d,h=1.2)=>{
      const bounds={ minX:x-w/2,maxX:x+w/2,minZ:origin+z-d/2,maxZ:origin+z+d/2 };
      list.push(bounds);
      if (h>=1.9) obstacles.push(new THREE.Box3(
        point(bounds.minX,floor-0.15,bounds.minZ),point(bounds.maxX,floor+Math.min(h,7.8),bounds.maxZ)));
    };
  }
  const block=floorBlock(lower,0);
  function inspect(x,z,name,lines,y=0) {
    sights.push({name,lines,x,z,y});
  }
  const height=buildValley(root,block,homeAt);
  buildCathedral(root,k,block,glass,inspect);
  buildAbbey(root,k,block,floorBlock(upper,upperY),inspect);
  k.finish();
  const turnMill=buildWillowmere(root,block,inspect);
  const plan=villageRoutes(lower,origin);
  const animals=farmLife(root,height);
  const map=createValleyMap();
  const {quests,offer}=createErrands();
  inspect(151.08,-0.54,'SMITH’S PATTERN',['A folded design bears the mark of the Church.']);
  inspect(stair.x,stair.start-1.5,'ORPHANAGE STAIR',['Climb south between the handrails for the dormitories, study and common room.']);
  const localLight=new THREE.PointLight(0xffc47a,0,12,1.7);
  root.add(localLight);
  let sheltered=false, cottage=-1;
  function roomLight(x,y,z) {
    cottage=homeAt(x,z);
    const inChurch=Math.abs(x)<18 && z<-18.5 && z>-79;
    const inWing=Math.abs(x)<32 && z<-18.5 && z>-65;
    const porch=Math.abs(x)<5 && z>=-18.5 && z<-14;
    sheltered=inChurch||inWing||porch||cottage>=0|| (Math.abs(x-165)<6 && Math.abs(z-3)<6);
    localLight.intensity=sheltered?(cottage>=0?6:9):0;
    localLight.position.set(x,y+3.16,z);
  }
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
  const max=actor({name:'MAX',robe:0x31577b,accent:0xd59c4f,scale:0.88},21,-34);
  const sister=actor({name:'SISTER',robe:0xf4ecd5,accent:0x263453,facing:-0.18},1,-24);
  const churchRoutes=new Map();
  churchRoutes.set(max,{x:21,radius:1.1,phase:0});
  churchRoutes.set(sister,{x:1,radius:1.45,phase:1});
  function churchActor(name,x,z,y,radius,lines,child=false) {
    const target=actor({name:child?'CHILD':'SISTER',robe:child?0x8c493a:0xe2d8c4,
      accent:child?0xd1ad86:0x394960,scale:child?0.69:0.98,facing:-0.4},x,z);
    target.position.y=y;
    churchRoutes.set(target,{x,radius,phase:actors.length});
    sights.push({name,target,lines});
  }
  churchActor('Sister Elin',-12,-28,0,1.7,['The orphanage stairs are in the west aisle, by the crossing. Walk up toward the front of the church.']);
  churchActor('Sister Ada',23,-49,0,2.6,['Max saved you a bun. He’s at the breakfast tables to the south. The kitchen is north of here.']);
  churchActor('Sister Iona',-24,-48,0,2.4,['The sacristy is south of here. Take the register down from the west shelves if you want to check the dates.']);
  churchActor('Pip',1,-26,upperY,3,['I drew a dragon on Max’s bunk. He says he’ll see one before I do.'],true);
  churchActor('Sister Lin',23,-34,upperY,1.6,['The study is quiet after supper. You may look through the atlas on the desk.']);
  sights.push({name:'SISTER',target:sister,lines:['Head down the nave and turn right at the first chandelier. Breakfast is in the east wing.']});
  sights.push({name:'MAX',target:max,lines:['I’ll wait here. Go on, talk to Sister.']});
  const patrols=new Map();
  for (const [id,[name,x,z,robe,accent,portrait,build,scale,prop,,line]] of residents.entries()) {
    const target=actor({name:prop==='hammer'?'ELDER':name,robe,accent,portrait,build:prop==='hammer'?1.52:build,scale:prop==='hammer'?0.71:scale,prop,
      smith:prop==='hammer',apron:prop==='apron'||prop==='hammer',cap:prop==='apron',hat:prop==='basket'},x,z);
    target.position.y=height(x,z);
    patrols.set(target,{id,x,z});
    sights.push({name,lines:[line],target});
  }
  const steps = [
    { name: 'MAX', task: 'Follow the aisle, then turn right for the dining hall. Find Max.', target: max,
      lines: ['You saved me the last bun. I thought the Sisters would catch you.',
        'We’ve shared a room here since we were little. Think we can talk the Church into sending us to the same village?',
        'Sister is waiting under the arch. Come on.'] },
    { name: 'SISTER', task: 'Meet Sister at the church doors.', target: sister,
      lines: ['I used to count your muddy footprints all the way down this aisle. Today you walk it for the last time.',
        'Three villages have sent their seals to AXIOM. Stand before them. When the light reaches you, choose where to swear your oath.'] },
    { name: 'THE SELECTION', task: 'Reach the seals. The east aisle leads to Willowmere.', x: 0, z: altarZ+3,
      lines: ['The second seal burns amber. Max steps forward.',
        '“Max, Emberwatch has chosen you. Train with its watch and hold the pass against monsters.”',
        'Blue for the dragon, amber for the wolf, violet for the heron. Three lights pool at your feet.',
        '“Cael, hold out your hand. Which village will you serve first?”'] },
    { name: 'MAX', task: 'Say goodbye to Max to leave the valley.', target: max,
      lines: ['Different roads, then. Here. Half a bun for the climb.',
        'Write to me when you reach the peak. I want to know what a dragon looks like.'] }
  ];
  let stage = 0, seal=0;
  if(import.meta.env?.DEV && new URLSearchParams(location.search).get('view')==='selection'){
    stage=2;
    churchRoutes.delete(max);
    max.position.set(-1.85,0,altarZ+3);
  }
  function choose(id){
    seal=id;
    const place=regions[id];
    steps[3].task='Speak to Max to depart for '+place.name+'.';
    steps[3].lines=[
      'The '+place.seal+' seal. You’re going to '+place.name+'! Find '+place.smith+' at the forge before you head out.',
      id===1?'I’ll go ahead with the night watch. Meet me in the square after you get your sword.':
        id===2?'Look for our crest on the harbour crates. I’ll keep an eye on the road at Emberwatch.':
        'Different roads, then. Here. Half a bun for the climb. Write to me when you meet Ryujin.'
    ];
  }
  let speaker=null;
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  function clearSight(p,t,d) {
    ray.origin.set(p.x,p.y+1.6,p.z);
    ray.direction.set(t.x-p.x,0,origin+t.z-p.z).normalize();
    return !obstacles.some(box=>ray.intersectBox(box,hit) && ray.origin.distanceTo(hit)<d);
  }
  function nearby(p) {
    let best=null, distance=3.95;
    for (const candidate of [steps[stage],...sights]) {
      if (candidate!==steps[stage] && ((candidate.target===max && stage!==1) ||
          (candidate.target===sister && stage!==0))) continue;
      const t=candidate.target?.position ?? candidate;
      if (Math.abs(p.y-(t.y??0))>2.4) continue;
      const d=Math.hypot(p.x-t.x,p.z-origin-t.z);
      if (d>=distance) continue;
      if (!clearSight(p,t,d)) continue;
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
    const mission=offer(choice.name);
    const lines=[...choice.lines];
    if (mission) lines.push(mission.line,mission.last?
      mission.quest.title+' complete. +40 XP. Evidence added to your journal.':
      mission.quest.title+' — '+mission.quest.stages[mission.quest.index+1][1]);
    if (choice===steps[3]) {
      const completed=quests.filter(q=>q.index===q.stages.length);
      if (completed.length) lines.unshift('Keep those notes safe. If the Church planned this before the ceremony, we need to know why.');
    }
    startStory(choice.name,lines,()=>{
      speaker=null;
      if (mission) {
        mission.quest.index++;
        if (mission.last) onReward(mission.quest);
      }
      if (choice!==steps[stage]) return;
      stage++;
      if (stage===2) {
        churchRoutes.delete(max);
        max.position.set(-1.85,0,altarZ+3);
        max.rotation.y=0.56;
      }
      onAdvance(steps[stage]);
    });
  }
  function frameResident(player, target, desired) {
    const resident=speaker?.target;
    if (!resident) return;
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
    if (cottage>=0) c.y=Math.min(c.y,3.3);
    if (target.y>upperY && d<1.35) {
      // Pull above the shoulder at a wall instead of entering the player's head.
      c.y=Math.min(upperY+6.8,target.y+2.25);
    }
    if (onStairs(target.x,target.z-origin)) {
      if (d>3.1) ray.at(3.1,c);
      c.y=Math.max(c.y,target.y+1.26);
    }
  }
  function district(p) {
    const x=p.x,z=p.z-origin;
    if (cottage>=0) {
      const owner=homeNumbers.indexOf(cottage);
      return owner<0?'WILLOWMERE · COTTAGE '+(cottage+1):residents[owner][0].split(' ·')[0].toUpperCase()+'’S COTTAGE';
    }
    if (onStairs(x,z)) return 'ORPHANAGE STAIR';
    if (p.y>7.5) {
      if (x<-17) return z<-31.5?'GIRLS’ DORMITORY':'BOYS’ DORMITORY';
      if (x>17) return z<-31.5?'STUDY & LIBRARY':'SISTER’S QUARTERS';
      return z>-19?'ORPHANAGE BALCONY':'ORPHANAGE · COMMON ROOM';
    }
    if (Math.abs(x)<32 && z<-19 && z>-65) {
      if (x>18) return z<-54?'KITCHEN':'DINING HALL';
      if (x<-18) return z<-54?'STORAGE':'SACRISTY';
    }
    if (Math.abs(x)<18.5 && z<-18 && z>-79) {
      if (x<-10) return 'AXIOM ARCHIVES';
      if (x>10 && Math.abs(z+49)>6) return 'VOTIVE CHAPEL';
      return 'CHURCH OF AXIOM';
    }
    if (Math.abs(x)<32 && z>=-19 && z<32) return 'CHURCH FORECOURT';
    for (const [label,px,pz] of places.slice(2)) {
      if (Math.hypot(px-x,pz-z)<18) return 'WILLOWMERE · '+label.toUpperCase();
    }
    return x>78?'WILLOWMERE':'THE VALLEY ROAD';
  }
  function update(p, dt, time, yaw, line) {
    p.x = THREE.MathUtils.clamp(p.x,extent.west,extent.east);
    p.z = THREE.MathUtils.clamp(p.z,origin+extent.north,origin+extent.south);
    const localZ=p.z-origin;
    const footprint=(Math.abs(p.x)<18.5&&localZ<-18&&localZ>-79) ||
      (Math.abs(p.x)<32&&localZ<-18&&localZ>-65) ||
      (Math.abs(p.x)<5.9&&localZ>=-18&&localZ<=-7);
    p.y=footprint?churchFloor(p.x,localZ,p.y):height(p.x,localZ);
    roomLight(p.x,p.y,localZ);
    turnMill(time,dt);
    animals(time,dt,p.x,localZ);
    if (map.open) {
      const objectives=quests.map(q=>{
        const name=q.stages[q.index]?.[0];
        const next=sights.find(s=>s.name===name);
        return next?.target?.position??next;
      });
      map.draw(p.x,localZ,yaw,steps[stage].target?.position??steps[stage],objectives);
    }
    for (const [i, actor] of actors.entries()) {
      const route=patrols.get(actor);
      const pos=actor.position;
      const distance=Math.hypot(pos.x-p.x,pos.z-localZ);
      const talking=speaker?.target===actor;
      const watch=distance<4.4 && Math.abs(p.y-pos.y)<2.5 && clearSight(p,pos,distance);
      let travel=0;
      if (talking || watch) {
        const angle=Math.atan2(p.x-pos.x,localZ-pos.z);
        const turn=angle-actor.rotation.y;
        actor.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-10*dt));
      } else if (route) {
        travel=travelTo(actor,route,schedule(route,climate.hour,climate.storm),dt,plan);
        pos.y=height(pos.x,pos.z);
      } else if (churchRoutes.has(actor)) {
        const walk=churchRoutes.get(actor);
        const quiet=climate.hour<6 || climate.hour>=20;
        if (!quiet) walk.phase+=dt*0.58;
        const dx=THREE.MathUtils.clamp(walk.x+walk.radius*Math.sin(walk.phase)-pos.x,-dt*1.4,dt*1.4);
        pos.x+=dx;
        travel=Math.abs(dx);
        actor.rotation.y=THREE.MathUtils.damp(actor.rotation.y,Math.sign(dx)*Math.PI/2,6,dt);
      }
      actor.visible=distance<60;
      if (!actor.visible) continue;
      const dx = p.x - actor.position.x, dz = p.z - origin - actor.position.z;
      const dist = Math.hypot(dx,dz);
      if (dist < 0.95 && Math.abs(pos.y-p.y)<2) {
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
      const chosen = speaker===steps[2] ? (line<2?1:Math.floor(time*1.4)%3) : stage===3 ? seal : -1;
      mesh.material.emissiveIntensity = i === chosen ? 4 : 1.2;
    }
  }
  return { start:point(0,height(0,26),origin+26), origin, quests, nearby, converse, update, district, frameResident, constrainCamera,
    choose, get selecting(){return stage===3;},
    colliders:p=>p.y>7.44?upper:lower,
    get sheltered(){return sheltered;},
    get mapOpen() { return map.open; },
    toggleMap:map.toggle, remove:()=>{map.remove();releaseReflections(root);root.visible=false;scene.remove(root);},get step(){return steps[stage];} };
}
