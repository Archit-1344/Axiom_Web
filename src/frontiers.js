import {buildDistrict} from './districts.js';
import {createStory} from './witnesses.js';
import {items,regions} from './progression.js';
import {marketLane,reflect,cafe} from './market.js';
import {shell} from './doors.js';
import * as THREE from 'three';
import {kit,cedar,stone,brass,slate,jade,lamp,ink,stoneMaps,point} from './architecture.js';
import {createSoilMaps} from './surfaces.js';
import {buildVillager,animateFace} from './characters.js';
import {poseActor} from './rig.js';
import {buildForge,dwarf} from './forge.js';
import {buildImp,animateImp} from './creatures.js';

const paths=[
  [],
  [
    ['The silent bell','Max','Check the watch bell west of the square.','I was at drill when the bells rang. No one had seen an imp yet. Look inside the western bell.',
      'A copper spring bears the Church seal. A timer, set for dusk.','A timed alarm? Then they knew when to send us out. Take the spring to Ryujin.',-29,-9],
    ['Under the ash','Bran · Wolf guard','Clear the north gate and inspect the cart.','Two imps broke loose near the north gate. Clear them out and search the cart.',
      'The cage was opened from the outside. A black collar is wedged in the hinge.','The same clasps as the orphanage seals. Wear this mail on the pass.',4,-39]
  ],
  [
    ['Salt on the seal','Ari · Fox courier','Search the cargo at the eastern jetty.','The customs ledger says grain. I heard breathing in those crates. Look on the east jetty.',
      'A torn manifest lists cages bound for Shenlong, paid for by the orphanage.','I’ll tell the boatmen. Show the manifest to the Dragon Emperor.',29,-9],
    ['A drowned hymn','Osa · Antler sage','Defeat the shore imps and read the north shrine.','The shore imps guard a hymn stone. The Sisters once made me sing its words.',
      'Beneath the moss is a fourth verse. “Bind the spirit before the child can name it.”','Why did the Sisters omit that verse? Take the reed mantle. It will shelter your spirit.',-4,-39]
  ]
];

function landscape(root,k,block,id){
  const coast=id===2;
  const cloth=new THREE.MeshStandardMaterial({...stoneMaps,color:coast?0x157676:0x952a23});
  const plaster=new THREE.MeshStandardMaterial({...stoneMaps,color:coast?0xffe0ab:0x856d62});
  const soil=new THREE.PlaneGeometry(180,180,120,120).rotateX(-Math.PI/2);
  const pos=soil.attributes.position;
  const ground=new THREE.Mesh(soil,new THREE.MeshStandardMaterial({...createSoilMaps(coast?'salt':'basalt'),vertexColors:true}));
  const colors=[],sand=new THREE.Color(coast?0xc6b37c:0x62433b),road=new THREE.Color(coast?0xf4d99d:0xbf8051);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),d=Math.max(Math.abs(x),Math.abs(z));
    const rim=THREE.MathUtils.smoothstep(d,43,66);
    const canal=coast?THREE.MathUtils.smoothstep(6-x,0,3)*(1-THREE.MathUtils.smoothstep(Math.abs(z-3),3,4.5)):0;
    pos.setY(i,-0.08-1.8*canal+rim*(coast?-4:14+5*Math.cos(x*0.4+z*0.13)));
    const path=Math.min(Math.abs(x),Math.abs(z+9),Math.abs(z-14),Math.abs(x-13));
    colors.push(...sand.clone().lerp(road,1-THREE.MathUtils.smoothstep(path,1.3,3.2)).toArray());
    soil.attributes.uv.setXY(i,x/4,z/4);
  }
  soil.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  soil.computeVertexNormals();
  ground.receiveShadow=true;
  root.add(ground);
  if(coast){
    const water=new THREE.Mesh(new THREE.PlaneGeometry(330,330).rotateX(-Math.PI/2),
      new THREE.MeshStandardMaterial({color:0x237e8c,roughness:0.21,metalness:0.32}));
    water.position.y=-0.34;
    root.add(water);
    reflect(root,330,330,-0.33,0,true);
    marketLane(root,k,block);
    // An inlet cuts across the southern market. Leave the planked bridge open.
    block(-23,3,40,7.5,1.1);
    block(4.25,3,2.5,7.5,1.1);
    for(let j=-10;j<=10;j++)k.cube(cedar,0,0.012,3+j*0.48,6.6,0.13,0.464);
    for(const s of [-1,1]){
      k.cube(cedar,-19,-0.23,3+s*4.17,49,0.57,0.42);
      k.cube(cedar,s*3,0.91,3,0.16,0.18,9.64);
      for(let j=-2;j<=2;j++){
        k.pole(cedar,s*3,0.24,3+2.3*j,0.16,2.16);
        k.pole(brass,s*3,1.28,3+2.3*j,0.19,0.18);
        if(Math.abs(j)===2)k.lantern(s*3,1.73,3+2.3*j,0.71);
      }
    }
    for(const x of [-11,-24,-37]){
      k.emit(k.ball,cedar,x,0,3,4.31,0.76,1.42);
      k.emit(k.ball,cloth,x,0.35,3,3.82,0.61,1.31);
      k.pole(cedar,x,3.5,3,0.1,7.4);
      k.emit(k.tip,plaster,x+1,4.67,3,1.34,4.66,0.18);
      k.emit(k.tip,cloth,x-1.45,3.57,3,1.57,4.31,0.19);
    }
    for(let j=0;j<52;j++){
      const x=-5-j*0.72,z=3+2.61*Math.cos(j*2);
      k.pole(jade,x,-0.3,z,0.35,0.12);
      if(j%3===0)k.emit(k.ball,lamp,x,-0.18,z,0.15,0.12,0.15);
    }
    for(const s of [-1,1])for(let j=0;j<38;j++){
      const x=s*(25+j*0.68);
      k.cube(cedar,x,0.012,-9,0.65,0.12,5);
      if(j%5===0) for(const a of [-1,1])k.pole(cedar,x,0.31,-9+a*2.3,0.19,2);
    }
    for(let i=0;i<10;i++){
      const x=55*Math.cos(i*0.73),z=61*Math.sin(i*0.73);
      k.emit(k.ball,cedar,x,0,z,4.4,0.84,1.65);
      k.pole(cedar,x,4,z,0.11,8);
      k.emit(k.tip,cloth,x+1.5,4.9,z,2.08,5.85,0.14);
    }
  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,rad=coast?91:64;
    const h=coast?10+i%6*3:22+i%7*4;
    k.emit(k.boulder,plaster,Math.cos(a)*rad,h*0.27,Math.sin(a)*rad,9,h,12,a,coast?0x64988a:0x655560);
  }
  for(const s of [-1,1]){
    const houses=coast?[[32,28],[15,33],[28,16],[26,-19],[14,-28],[36,-35]]:
      [[30,27],[15,30],[31,9],[30,-24],[16,-28],[33,-38]];
    for(const [u,z] of houses){
      const x=s*u;
      const home=new THREE.Group();
      home.position.set(x,0,z);
      root.add(home);
      const isCafe=coast && u===28 && z===16;
      const localBlock=(u,v,w,d,h=5.45)=>block(x+u,z+v,w,d,h);
      shell(home,10,8,5.45,2.4,plaster,localBlock,isCafe);
      if(isCafe)cafe(home,localBlock);
      for(const a of [-1,1]){
        k.cube(cedar,x+a*4.93,2.88,z+4,0.29,5.77,0.49);
        if(!isCafe)k.cube(lamp,x+a*3,2.92,z+4.06,1.42,1.91,0.14);
        k.cube(cedar,x+a*3,2.96,z+4.17,0.14,2.01,0.13);
        k.cube(cedar,x+a*3,2.92,z+4.17,1.54,0.14,0.13);
        k.cube(coast?jade:slate,x+a*3,coast?6.25:7.1,z,coast?6.54:7.74,0.47,10.7,[0,0,-a*(coast?0.28:0.66)]);
        k.cube(cedar,x+a*3,coast?6.25:7.1,z+5.26,coast?6.56:7.74,0.48,0.25,[0,0,-a*(coast?0.28:0.66)]);
        if(coast){
          k.pole(cedar,x+a*4.8,2.5,z+5.08,0.13,5.1);
          k.cube(cloth,x+a*3,4.29,z+4.9,2.8,0.19,2.44,[0.28,0,0]);
        }
      }
      for(let j=0;j<9;j++) k.cube(cedar,x,5.35+j*(coast?0.21:0.48),z,10.2-1.12*j,coast?0.22:0.49,8.1);
      k.lantern(x,4.24,z+4.62);
    }
    for(let i=0;i<15;i++){
      const x=s*(39+2*Math.cos(i*5)),z=i*5.5-40;
      k.pole(cedar,x,2.8,z,0.25,5.6);
      block(x,z,0.53,0.53,6);
      if(coast)for(let j=0;j<9;j++){
        const angle=j*0.7;
        k.emit(k.ball,cloth,x+1.7*Math.sin(angle),5.35+Math.sin(j),z+1.7*Math.cos(angle),0.74,0.33,2.48,[0.31,angle,0],0xabdc93);
      } else for(let j=0;j<3;j++) k.emit(k.tip,jade,x,4+j*1.97,z,2.7-j*0.57,5,2.7-j*0.57);
    }
    const x=s*8;
    k.pole(coast?cedar:stone,x,5,-34,coast?1:3,10);
    if(coast){
      for(let n=0;n<3;n++){
        k.pole(brass,x,8+n*2.5,-34,1.14,0.41);
        k.emit(k.tip,jade,x,9.48+n*2.5,-34,4-n*0.87,3.29,4-n*0.87);
      }
    }else{
      k.emit(k.tip,slate,x,12,-34,4.27,5,4.27);
      for(const y of [1,4,9.4])k.pole(ink,x,y,-34,3.38,0.46);
      for(let j=0;j<8;j++)k.cube(stone,x+2.94*Math.sin(j*Math.PI/4),10,-34+2.94*Math.cos(j*Math.PI/4),0.92,1.74,0.96);
    }
    k.cube(cloth,x,6,coast?-32.97:-30.95,2.35,5.6,0.15);
    block(x,-34,6,6,12);
    if(!coast){
      k.cube(stone,s*5.8,3.3,17,2.56,6.6,2.8);
      block(s*5.8,17,2.56,2.8,6);
      for(const y of [0.41,4.25,6.5])k.cube(ink,s*5.8,y,17,2.87,0.42,3.15);
      k.cube(cloth,s*5.8,3.24,18.48,1.7,4.2,0.14);
      k.emit(k.ring,brass,s*5.8,3.56,18.62,0.54,0.54,0.54);
      k.lantern(s*4.1,4.88,17.6,1.23);
      k.beam(cedar,point(s*4.68,3.66,17),point(s*2.1,6.32,17),0.25);
      for(const z of [-19,-6,9]){
        k.pole(ink,s*5,0.84,z,0.36,1.69);
        k.pole(brass,s*5,1.59,z,0.67,0.37);
        for(let j=-2;j<=2;j++) k.emit(k.tip,lamp,s*5+0.19*j,2.1,z,0.23,1.89-0.43*Math.abs(j),0.27);
        block(s*5,z,1.3,1.3,1.6);
      }
    }
    for(let i=0;i<12;i++){
      const x=s*(8+i*2.8);
      if(!coast)k.cube(stone,x,2.77,-42,2.74,5.64+i%2,2);
      k.pole(cedar,x,3.27,40,0.19,6.53);
      k.cube(cloth,x,5.56,40,1.73,1.47,0.09);
    }
  }
  if(coast){
    for(const s of [-1,1]){
      k.pole(cedar,s*6,3.8,16,0.14,7.6);
      block(s*6,16,0.3,0.3,8);
      for(let j=0;j<8;j++) {
        const a=j*0.785;
        k.emit(k.ball,jade,s*6+Math.sin(a)*1.51,7.48,16+Math.cos(a)*1.51,0.55,0.23,2.21,[0.22,a,0]);
      }
      k.beam(cedar,point(s*6,6.48,16),point(0,5.08,16),0.047);
      for(let j=1;j<6;j++)k.lantern(s*j,4.74+0.23*j,16,0.59);
    }
  }else{
    k.cube(cedar,0,6.41,17,14.6,0.82,1.69);
    for(let j=-5;j<=5;j++) k.emit(k.tip,cloth,j,5.5,17,0.39,0.99,0.109,[Math.PI,0,0]);
    for(let i=-7;i<=7;i++)k.cube(stone,i,7,17,0.84,1.04+i%2*0.24,1.79);
  }
  k.cube(cedar,0,8,-34,16.2,0.63,1.2);
  k.emit(k.ring,brass,0,6,-34,1.75,1.75,1.75);
  for(const [i,q] of paths[id].entries()){
    const x=q[6],z=q[7];
    k.cube(cedar,x,0.54,z,2.6,1.15,1.64);
    block(x,z,2.6,1.64,1.21);
    if((i===0)!==coast){
      for(const s of [-1,1]) k.pole(cedar,x+s,1.91,z,0.14,3.74);
      k.cube(cedar,x,3.78,z,3.14,0.28,0.66);
      k.emit(k.tip,brass,x,2.51,z,0.89,2,0.89);
      k.pole(brass,x,1.64,z,0.83,0.21);
    }else for(const s of [-1,1]) k.emit(k.ring,ink,x+s*1.06,0.64,z+0.91,0.61,0.61,0.61);
    k.emit(k.gem,lamp,x,1.49,z+0.57,0.19,0.38,0.19);
  }
}

export function buildRegion(scene,id,first=false){
  const root=new THREE.Group(),offset=id*1250;
  root.position.z=offset;
  root.name=regions[id].name;
  scene.add(root);
  const colliders=[],actors=[],enemies=[];
  function block(x,z,w,d,h=1){
    colliders.push({minX:x-w/2,maxX:x+w/2,minZ:offset+z-d/2,maxZ:offset+z+d/2,h});
  }
  const k=kit(root);
  if(id) landscape(root,k,block,id);
  k.finish();
  const fx=id?13:14, fz=id?5:3;
  const forge=buildForge(root,fx,fz,id,block);
  function actor(name,x,z,kind,robe,lines){
    const model=kind==='smith'?dwarf(x,z,false):buildVillager({name,kind,robe,accent:0xe2b672,
      prop:kind==='stag'?'staff':null,scale:name==='Max'?0.88:1}).group;
    model.position.set(x,0,z);
    root.add(model);
    const entry={name,model,x,z,lines};
    actors.push(entry);
    return entry;
  }
  const story=createStory(id,first);
  const illuminate=buildDistrict(root,id,story,block);
  const keeper=actor(story.keeper,story.x,story.z,story.kind,[0x456756,0x994d35,0x26758c][id]);
  const sites=story.paths.map((path,index)=>({...path,name:path.site,index}));
  const smith=actor(regions[id].smith,fx-1.47,fz+1.25,'smith');
  const quests=paths[id].map(([title,name,task,intro,evidence,end,x,z],i)=>{
    const giver=actor(name,i?-12:2,i?-13:-6,id===1?(i?'wolf':'human'):(i?'stag':'fox'),i?0x673b40:0x31577b);
    const q={title,task,intro,evidence,end,x,z,giver,index:0,combat:i===1};
    giver.quest=q;
    return q;
  });
  if(id){
    actor(id===1?'Ivar · Antler medic':'Lua · Wolf sailor',-8,8,id===1?'stag':'wolf',0x4c7875,
      [id===1?'The novices on the north road carry collars instead of salves. Follow the bells.':'The last ship from AXIOM sailed without lanterns. I counted three cages on its deck.']);
    actor(id===1?'Fenn · Fox scout':'Vale · Tide keeper',19,-12,id===1?'fox':'stag',0x855532,
      ['The gate to the north stands between two towers. Check the journal for assignments.']);
    for(const x of [-2,2]){
      const model=buildImp();
      model.position.set(x,0,offset-31);
      scene.add(model);
      enemies.push({model,home:model.position.clone(),regional:true,health:110,maxHealth:110,defeated:false,cool:0,xpReward:35,name:id===1?'ASH IMP':'SHORE IMP'});
    }
  }
  const marker=new THREE.Mesh(new THREE.OctahedronGeometry(0.32),lamp);
  root.add(marker);
  let speaker=null;
  const inside=p=>Math.abs(p.x-fx)<6 && Math.abs(p.z-offset-fz)<5.3;
  const interactions=[...actors,...quests,...sites];
  function nearby(p){
    const z=p.z-offset;
    let closest=null,range=3.65;
    for(const entry of interactions){
      if(entry===smith&&!inside(p))continue;
      const d=Math.hypot(entry.x-p.x,entry.z-z);
      if(d<range){range=d;closest=entry;}
    }
    return closest;
  }
  function interact(entry,p,start,finish,decide){
    speaker=entry.model;
    let lines=entry.lines,after=()=>{};
    if(entry===keeper){
      lines=story.done?[story.path.aftermath,story.reported?'Thank you for telling Ryujin.': 'Ryujin should hear this. You’ll find him at the Chief’s Hall.']:[story.opening];
      if(!story.done)after=()=>decide(story);
    }else if(sites.includes(entry)){
      if(story.done)lines=[story.choice===entry.index?story.path.evidence:'The choice has been made. '+story.path.evidence];
      else if(story.choice!==entry.index)lines=['Speak to '+story.keeper+' about this place. You can change your plan there.'];
      else{
        lines=[entry.result,story.title+' · 90 XP · '+story.count+' × '+items[entry.item].name];
        after=()=>{
          if(!story.resolve(entry.index,p))return;
          illuminate(entry.index);
          finish(story);
        };
      }
    }else if(entry===smith){
      const newArrival=!p.bag[regions[id].weapon];
      const text=p.forge(id);
      lines=[text,'Press B for your sword technique. Open Magic with K to study spells, or Roads to visit another village.'];
      if(newArrival)lines.splice(1,0,story.keeper+' is asking for you. Follow the diamond, or press G to follow your other work.');
      after=()=>finish(null);
    }else if(entry.quest){
      const q=entry.quest;
      if(!q.index){lines=[q.intro,q.task];after=()=>q.index=1;}
      else if(q.index===1)lines=[q.task];
      else if(q.index===2){
        const prize=q.combat?(id===1?'mail':'mantle'):'ore';
        lines=[q.end,q.title+' complete.  +85 XP · '+(q.combat?(id===1?'Watch mail':'Reed mantle'):'2 star iron')];
        after=()=>{q.index=3;p.add(prize,q.combat?1:2);p.gain(85);finish(q);};
      }else lines=[q.end];
    }else if(!entry.model){
      const blocked=entry.combat && enemies.some(e=>!e.defeated);
      lines=[!entry.index?'Someone in the square may know what to look for here.':blocked?'Clear the imps by the north gate first.':entry.evidence];
      if(entry.index===1&&!blocked)after=()=>entry.index=2;
    }
    start(entry.name??entry.title,lines,()=>{speaker=null;after();});
  }
  function objective(p,includeStory=true){
    if(!p.bag[regions[id].weapon])return {x:smith.x,z:smith.z,task:(id?'Enter the forge on the right. ':'Cross the bridge to the forge on the right. ')+'Speak to '+smith.name+'.'};
    if(includeStory && story.tracking && !story.done)return story.goal;
    const q=quests.find(q=>q.index===1||q.index===2)??quests.find(q=>!q.index);
    if(!q)return null;
    if(q.index===1)return q;
    return {x:q.giver.x,z:q.giver.z,task:(q.index?'Report to ':'Meet ')+q.giver.name+'.'};
  }
  function update(player,p,dt,time,domino,hurt,dialogue){
    const z=player.z-offset;
    forge(time,dt);
    for(const {model,x,z:v} of actors){
      const range=Math.hypot(x-player.x,v-z);
      if(range<5) {
        const a=Math.atan2(player.x-x,z-v)-model.rotation.y;
        model.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-9*dt));
      }
      model.visible=range<68;
      if(!model.visible || (range>27 && Math.floor(time*12)===model.userData.poseTick))continue;
      model.userData.poseTick=Math.floor(time*12);
      poseActor(model,time+x,dt);
      animateFace(model,time,speaker===model);
    }
    const goal=objective(p);
    marker.visible=!!goal&&!dialogue;
    if(goal){
      const atDoor=!p.bag[regions[id].weapon]&&!inside(player);
      marker.position.set(atDoor?fx:goal.x,3.33+0.21*Math.sin(3*time),atDoor?fz+5.2:goal.z);
    }
    marker.rotation.y=time;
    for(const e of enemies){
      if(e.defeated||dialogue)continue;
      const pos=e.model.position;
      const diff=player.clone().sub(pos);
      diff.y=0;
      const d=diff.length();
      e.cool-=dt;
      let travel=0;
      if(!domino.isStaggered(e)){
        if(d>14)diff.subVectors(e.home,pos);
        if(diff.length()> (d>14?0.25:2.05)){
          travel=dt*2.7*domino.getEnemySpeedMultiplier();
          pos.addScaledVector(diff.normalize(),travel);
        }else if(d<=2.1 && e.cool<=0){hurt(12*domino.getEnemyDamageMultiplier());e.cool=1.7;}
        e.model.rotation.y=Math.atan2(diff.x,diff.z);
      }
      pos.z=THREE.MathUtils.clamp(pos.z,offset-41,offset+39);
      poseActor(e.model,time,dt,travel);
      animateImp(e.model,time,e.cool>1.42?1:0);
    }
  }
  return {id,root,offset,story,colliders,forge,actors,quests,smith,enemies,inside,nearby,interact,objective,update,
    get speaker(){return speaker;},setVisible(v){root.visible=v;for(const e of enemies)e.model.visible=v&&!e.defeated;}};
}
