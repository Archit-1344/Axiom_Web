import {swordHand,greatswordPose} from './swords.js';
import {travelGear} from './travelGear.js';
import * as THREE from 'three';
import {buildVillager,animateFace} from './characters.js';
import {poseActor} from './rig.js';
import {mesh,loft,silk} from './modeling.js';

export function createHero(root,p) {
  const {group}=buildVillager({name:'CAEL',hero:true,portrait:'guide',robe:0x535034,accent:0x514133,scale:0.845,build:0.93});
  root.add(group);
  const joint=name=>group.getObjectByName(name);
  const hand=joint('Wrist.L'),arm=joint('Shoulder.L'), chest=joint('ChestJoint');
  const gear=travelGear(root,chest,joint);
  const elbow=joint('Elbow.L');
  const open=joint('OpenHand');
  const equip=swordHand(hand,open.userData.skin);
  const support=joint('SupportHand');
  const otherWrist=joint('Wrist.R');
  const assist=swordHand(otherWrist,open.userData.skin,true);
  const twoHands=greatswordPose(joint);
  const shoulders=[arm,joint('Shoulder.R')];
  const lowerJoints=[elbow,hand,joint('Elbow.R'),otherWrist];
  const aim=new THREE.Euler(0,0,0,'YXZ');
  const inverse=new THREE.Quaternion();
  const armour=new THREE.MeshStandardMaterial({...silk,color:0x5e3627});
  const vest=mesh(chest,loft([[-0.39,0.318,0.231],[-0.19,0.325,0.237],[0.115,0.37,0.249]],0.018,72),armour);
  const slash=mesh(root,new THREE.RingGeometry(1.35,1.58,64,1,0,3.9),
    new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  slash.castShadow=false;
  const aura=mesh(root,new THREE.IcosahedronGeometry(1.36,1),new THREE.MeshBasicMaterial({
    color:0x56ddff,wireframe:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  }),0,1.19,0);
  aura.castShadow=false;
  let action='',duration=0,remaining=0,t=0;
  function play(kind,seconds){
    action=kind;duration=remaining=seconds;
  }
  function update(dt,distance,guard,rain,infusion){
    t+=dt;
    const heavy=p.weapon==='cleaver';
    for(const shoulder of shoulders)shoulder.rotation.y=0;
    for(const bone of lowerJoints)bone.rotation.set(0,0,0);
    poseActor(group,t,dt,distance,true);
    gear(dt,t,distance, rain && !heavy && !guard && remaining<=0);
    animateFace(group,t,false);
    aura.visible=p.shield>0 || p.rush>0;
    aura.rotation.y=t*0.74;
    aura.material.opacity=p.rush?0.36:0.14+0.04*Math.sin(5*t);
    open.visible=!p.weapon;
    equip(p.weapon,infusion,t);
    assist(heavy);
    support.visible=!heavy;
    vest.visible=!!p.armour;
    armour.color.set(p.armour==='mail'?0x8795a2:p.armour==='mantle'?0x2b7372:0x70442e);
    armour.metalness=p.armour==='mail'?0.72:0.1;

    remaining=Math.max(0,remaining-dt);
    const u=duration?1-remaining/duration:1, swing=Math.sin(u*Math.PI);
    const spin=action==='whirl'||action==='fury'||action==='torrent';
    const attacking=remaining>0 && action!=='roll' && !!p.weapon;
    group.rotation.y=spin && attacking ? u*Math.PI*2 : 0;
    if(heavy){
      twoHands(attacking?swing:0,Math.cos(u*Math.PI),guard&&!attacking,action==='heavy'||action==='breaker',t);
    }else if(p.weapon){
      const weight=attacking ? swing : 0;
      const ready=guard && !attacking;
      const cut=Math.cos(Math.PI*u);
      const overhead=action==='heavy'||action==='breaker';
      const stride=arm.rotation.x*.24;
      arm.rotation.set((ready?-.78:-.14+stride)-weight*.91,
        (ready?-.5:0)+weight*cut*.91,.16+weight*.22);
      elbow.rotation.x=(ready?-1.13:-.32)+weight*.18;
      // Orient the entire fist relative to the chest, cancelling the arm swing.
      const pitch=ready?-.98:.36;
      const yaw=ready?-.95:.24;
      aim.set(THREE.MathUtils.lerp(pitch,overhead?-1.6*cut:.09-.65*cut,weight),
        THREE.MathUtils.lerp(yaw,overhead ? .12:2.15*cut,weight),ready ? .4:weight*.8);
      inverse.multiplyQuaternions(arm.quaternion,elbow.quaternion).invert();
      hand.quaternion.setFromEuler(aim).premultiply(inverse);
    }
    group.rotation.x=0;
    group.position.y=action==='sky' ? .44*swing:0;
    if(action==='sky' && attacking){
      arm.rotation.set(-1.4*swing,0,.08);
      elbow.rotation.x=-.12;
      hand.rotation.set(1.51*swing,0,0);
    }
    slash.visible=attacking;
    if(remaining<=0)return;
    if(action==='roll'){
      group.rotation.x=0.5*swing;
      group.position.y=-0.21*swing;
      return;
    }
    if(!attacking)return;
    chest.rotation.y+=0.73*Math.sin(2*Math.PI*u);
    slash.position.y=1.14+0.46*Math.cos(Math.PI*u);
    slash.rotation.set(Math.PI/2,0.37*Math.sin(6*u),u*3.8);
    slash.scale.setScalar(spin?2.5:1.25);
    slash.material.color.set(action==='fury'||p.weapon==='cleaver'?0xff6b1b:p.weapon==='sabre'?0x39f6ff:0xc1ebff).multiplyScalar(3);
    slash.material.opacity=swing*0.77;
  }
  return {play,update};
}
