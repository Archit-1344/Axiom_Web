import * as THREE from 'three';

export const basics = [
  ['mend','Mend','H',18,6,'Recover 26 health, plus 2 per extra Spirit.'],
  ['spark','Spark','X',9,1,'Fire a small homing spark at the nearest foe within 14 m.'],
  ['breathe','Gather Breath','Z',12,5,'Recover 40 stamina.']
];

export const arts = {
  jian: [
    ['sky','Shenlong Sky-Piercing Thrust','B',22,5,'Leap forward and pierce enemies along the dash.'],
    ['mist','Mist-Step Ascension','7',14,4,'Phase through enemies for a short dash.'],
    ['gale','Gale Blade Vortex','8',24,9,'Cut nearby foes and deflect magical attacks for 5s.'],
    ['qi','Dragon’s Breath Qi','9',25,11,'Chain lightning from sword hits for 7s.']
  ],
  cleaver: [
    ['breaker','Emberwatch Earth-Breaker','B',26,6,'Slam down with both hands and erupt lava within 6 m.'],
    ['shell','Magma Shell','7',24,10,'Absorb 32 damage for 8s. Shattering burns nearby foes.'],
    ['ash','Ashen Veil','8',21,8,'Blind and burn nearby enemies for 4s.'],
    ['core','Core Surge','9',28,12,'Sword hits ignite enemies around the target for 7s.']
  ],
  sabre: [
    ['torrent','Tideglass Torrential Slash','B',24,5,'Spin and unleash cutting waves within 9 m.'],
    ['cascade','Spirit Bolt Cascade','7',24,4,'Launch three homing bolts within 20 m.'],
    ['rip','Undertow Rip','8',22,7,'Pull nearby enemies into a damaging whirlpool.'],
    ['reflect','Abyssal Reflect','9',24,9,'Absorb and return incoming magic for 5s.']
  ]
};

const source = new Map();
for(const [weapon,rows] of Object.entries(arts)){
  for(const row of rows)source.set(row[0],weapon);
}

export function createMagic(scene,player,p,live,boss,hurt,hitBoss){
  const timers=new Map();
  const effects=[];
  const ring=new THREE.RingGeometry(.92,1,64,1,0,Math.PI*1.65);
  const ember=new THREE.OctahedronGeometry(.17);
  const colors={jian:0xabebff,cleaver:0xff5816,sabre:0x21ebff};
  const active=id=>timers.get(id)>0;
  const distance=t=>player.position.distanceTo(t.model.position);
  const nearby=r=>live().filter(t=>distance(t)<=r).sort((a,b)=>distance(a)-distance(b));
  const facing=new THREE.Vector3(0,0,1);
  const burns=new Map();
  const pierced=new Set();
  let infusion,defence,blind=0;
  const motes=new THREE.InstancedMesh(ember,new THREE.MeshBasicMaterial({
    transparent:true,depthWrite:false
  }),48);
  const transform=new THREE.Object3D();
  motes.frustumCulled=false;
  motes.visible=false;
  scene.add(motes);
  let time=0;
  function particles(dt){
    time+=dt;
    const lava=active('eruption'), ash=blind>0, shell=active('magma');
    const veil=active('barrier'), whirl=active('pull'), mist=active('cloud');
    motes.visible=lava||ash||shell||veil||whirl||mist;
    if(!motes.visible)return;
    motes.position.copy(player.position);
    const color=lava?0xff5112:ash?0x795447:shell?0x643e33:whirl?0x1ccdea:mist?0xdfefff:colors[source.get(defence)];
    motes.material.color.set(color).multiplyScalar(lava?4:1.3);
    motes.material.opacity=shell||lava ? .92:ash ? .26:.49;
    for(let i=0;i<motes.count;i++){
      const f=(i*.371+time*.95)%1;
      const a=i*2.4+time*(whirl?5:2);
      let r=1.15,y=.16+f*2.25;
      transform.scale.set(.42,.43,1.65);
      if(lava){
        r=2+i%5;
        y=Math.sin(f*Math.PI)*1.25;
        transform.scale.set(.54,7*y,.54);
      }else if(ash||mist){
        r=(ash?5:1.6)*f;
        transform.scale.setScalar(2.2+f*3);
      }else if(whirl){
        r=8*(1-f);
        y=.35;
        transform.scale.set(.38,.26,4);
      }else if(shell){
        r=.74;
        transform.scale.set(1,1.35,1);
      }else if(defence==='gale'){
        r+=f;
        transform.scale.z=3.2;
      }
      transform.position.set(Math.cos(a)*r,y,Math.sin(a)*r);
      transform.rotation.set(.12,-a,0);
      transform.updateMatrix();
      motes.setMatrixAt(i,transform.matrix);
    }
    motes.instanceMatrix.needsUpdate=true;
  }

  function effect(center,color,radius,life,target=null,delay=0){
    const material=new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,
      side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
    material.color.multiplyScalar(3);
    const mesh=new THREE.Mesh(target?ember:ring,material);
    mesh.position.copy(center);
    mesh.visible=false;
    scene.add(mesh);
    effects.push({mesh,center:center.clone(),life,time:-delay,radius,target});
  }

  function burst(center,color,radius){
    for(let i=0;i<3;i++)effect(center,color,radius,.58,null,i*.09);
  }

  function area(radius,damage){
    for(const enemy of nearby(radius))hurt(enemy,damage);
    hitBoss(facing,damage,radius,-2);
  }

  function ignite(enemy,damage){
    burns.set(enemy,{left:4,until:.5,damage});
  }

  function cast(row,power,direction,ground){
    const [id,,,,cd]=row;
    const color=colors[source.get(id)]??0x8effbc;
    const range=id==='spark'?14:20;
    if(id==='cascade'||id==='spark'){
      const targets=nearby(range);
      if(boss.fightActive && !boss.invuln && player.position.distanceTo(boss.headPos)<range){
        targets.push({model:{position:boss.headPos},boss:true});
      }
      if(!targets.length)return false;
      for(let i=0;i<(id==='cascade'?3:1);i++){
        const target=targets[i%targets.length];
        const damage=Math.round(power*(id==='spark' ? .52:.78));
        effect(player.position,color,0,.36,{enemy:target,damage},i*.13);
      }
    }else if(id==='sky'||id==='mist'){
      p.rush=id==='sky' ? .42:.32;
      p.iframes=p.rush+.14;
      direction.set(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
      pierced.clear();
      timers.set('cloud',p.rush+.15);
      if(id==='sky')timers.set('pierce',p.rush);
    }else if(id==='breaker'||id==='torrent'){
      const radius=id==='breaker'?6:9;
      timers.set('impact',.32);
      pending={id,radius,color,damage:Math.round(power*(id==='breaker'?2.4:1.85)),ground};

    }else if(id==='qi'||id==='core'){
      infusion=id;
      timers.set('infuse',7);
    }else if(id==='shell'){
      p.shield=32;
      p.ward=8;
      timers.set('magma',8);
    }else if(id==='gale'||id==='reflect'){
      defence=id;
      timers.set('barrier',5);
      if(id==='gale')area(5,power);
    }else if(id==='ash'){
      blind=4;
      for(const e of nearby(6))ignite(e,Math.ceil(power*.42));
      hitBoss(facing,power,6,-2);
    }else if(id==='rip'){
      area(9,power);
      timers.set('pull',1.6);
    }
    timers.set(id,cd);
    timers.set('casting',.45);
    if(id!=='breaker' && id!=='torrent')burst(player.position,color,3);
    return true;
  }

  let pending=null;
  function update(dt,power){
    for(const [k,v] of timers)timers.set(k,Math.max(0,v-dt));
    particles(dt);
    blind=Math.max(0,blind-dt);
    if(pending && !active('impact')){
      const {id,color,radius,damage,ground}=pending;
      pending=null;
      area(radius,damage);
      burst(player.position,color,radius);
      if(id==='breaker'){
        timers.set('eruption',.76);
        for(let i=0;i<8;i++){
          const pos=player.position.clone().add(new THREE.Vector3(Math.sin(i*.785)*3,0,Math.cos(i*.785)*3));
          ground(pos);
          effect(pos,color,1.35,.75);
        }
      }
    }
    if(active('pierce')){
      for(const e of nearby(2.8)){
        if(pierced.has(e))continue;
        pierced.add(e);
        hurt(e,power*2);
      }
      if(!pierced.has(boss)&&hitBoss(facing,power*2,4,-2))pierced.add(boss);
    }
    if(active('pull')){
      for(const e of nearby(9)){
        const d=distance(e);
        if(d>2)e.model.position.lerp(player.position,Math.min(dt*3,1-2/d));
      }
    }
    for(const [e,burn] of burns){
      if(e.defeated){burns.delete(e);continue;}
      burn.until-=dt;
      if(burn.until<=0){
        hurt(e,burn.damage);
        effect(e.model.position,0xff6317,1,.4);
        burn.until+=1;
        if(!--burn.left)burns.delete(e);
      }
    }
    for(let i=effects.length-1;i>=0;i--){
      const fx=effects[i];
      const {mesh,life,center,radius,target}=fx;
      fx.time+=dt;
      if(fx.time<0)continue;
      mesh.visible=true;
      const t=Math.min(1,fx.time/life);
      if(target){
        mesh.position.lerpVectors(center,target.enemy.model.position,t);
        mesh.position.y+=1.2+Math.sin(t*Math.PI)*1.3;
        mesh.rotation.y=t*7;
      }else{
        mesh.rotation.set(Math.PI/2+.15*Math.sin(t*6),0,t*6);
        mesh.position.y=center.y+.23+t*.74;
        mesh.scale.setScalar(.1+radius*t);
        mesh.material.opacity=1-t;
      }
      if(t>=1){
        if(target?.enemy.boss)hitBoss(facing,target.damage,40,-2);
        else if(target && !target.enemy.defeated)hurt(target.enemy,target.damage);
        scene.remove(mesh);
        mesh.material.dispose();
        effects.splice(i,1);
      }
    }
  }

  return {
    get infusion(){return active('infuse')?infusion:null;},
    cast,update,active,remaining:id=>timers.get(id)||0,
    reset(){
      if(active('magma'))p.shield=p.ward=0;
      timers.clear();
      motes.visible=false;
      pending=null;
      blind=0;
      burns.clear();
      for(const {mesh} of effects){scene.remove(mesh);mesh.material.dispose();}
      effects.length=0;
    },
    strike(pos,power){
      if(!active('infuse'))return;
      const fire=infusion==='core';
      burst(pos,fire?0xff5111:0xbeeaff,fire?4:2);
      for(const e of live()){
        if(e.model.position.distanceTo(pos)>(fire?4:6))continue;
        if(fire)ignite(e,Math.ceil(power*.36));
        else hurt(e,Math.ceil(power*.65));
      }
    },
    defend(raw,magic){
      if(magic && active('barrier')){
        if(defence==='reflect')hitBoss(facing,raw*2,80,-2);
        burst(player.position,colors[source.get(defence)],3);
        return true;
      }
      return blind>0 && !magic;
    },
    shatter(power){
      if(!active('magma'))return;
      timers.delete('magma');
      burst(player.position,colors.cleaver,5);
      area(5,power*2);
    }
  };
}
