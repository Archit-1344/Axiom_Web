import {travelGear} from './travelGear.js';
import * as THREE from 'three';
import {buildVillager,animateFace} from './characters.js';
import {poseActor} from './rig.js';
import {mesh,loft,leather,steel,gold,silk} from './modeling.js';

export function createHero(root,p) {
  const {group}=buildVillager({name:'CAEL',hero:true,portrait:'guide',robe:0x535034,accent:0x514133,scale:0.845,build:0.93});
  root.add(group);
  const joint=name=>group.getObjectByName(name);
  const hand=joint('Wrist.L'),arm=joint('Shoulder.L'), chest=joint('ChestJoint');
  const gear=travelGear(root,chest,joint);
  const blade=new THREE.Group();
  blade.position.set(0.023,-0.106,0.061);
  hand.add(blade);
  const metal=steel.clone();
  mesh(blade,new THREE.CylinderGeometry(0.035,0.035,0.41,16),leather);
  mesh(blade,new THREE.BoxGeometry(0.35,0.056,0.084),gold,0,0.21,0);
  mesh(blade,new THREE.SphereGeometry(0.058,16,12),gold,0,-0.219,0);
  const edge=mesh(blade,loft([[0.22,0.068,0.028],[1.45,0.049,0.02],[1.69,0.001,0.001]],0,6),metal);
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
  function update(dt,distance,guard,rain){
    t+=dt;
    poseActor(group,t,dt,distance,true);
    gear(dt,t,distance, rain && !guard && remaining<=0);
    animateFace(group,t,false);
    aura.visible=p.shield>0 || p.rush>0;
    aura.rotation.y=t*0.74;
    aura.material.opacity=p.rush?0.36:0.14+0.04*Math.sin(5*t);
    blade.visible=!!p.weapon;
    vest.visible=!!p.armour;
    armour.color.set(p.armour==='mail'?0x8795a2:p.armour==='mantle'?0x2b7372:0x70442e);
    armour.metalness=p.armour==='mail'?0.72:0.1;
    metal.color.set(p.weapon==='cleaver'?0xbc865f:p.weapon==='sabre'?0x70eee8:0xc7d5df);
    edge.scale.x=p.weapon==='cleaver'?2.4:1.28;
    edge.scale.y=p.weapon==='sabre'?0.88:1;
    blade.rotation.x=guard?0.1:2.19;
    blade.rotation.z=guard?0.74:0.24;
    arm.rotation.y=0;
    if(guard){arm.rotation.x=-1.19;arm.rotation.y=-0.6;blade.rotation.x=1.25;}
    remaining=Math.max(0,remaining-dt);
    const u=duration?1-remaining/duration:1, swing=Math.sin(u*Math.PI);
    const spin=action==='whirl'||action==='fury';
    group.rotation.y=spin?u*Math.PI*2:0;
    group.rotation.x=0;
    group.position.y=0;
    slash.visible=remaining>0 && action!=='roll';
    if(remaining<=0)return;
    if(action==='roll'){
      group.rotation.x=0.5*swing;
      group.position.y=-0.21*swing;
      return;
    }
    chest.rotation.y+=0.73*Math.sin(2*Math.PI*u);
    arm.rotation.x=-1.1-1.41*Math.cos(u*2.65);
    arm.rotation.y=-0.83+u*1.85;
    blade.rotation.x=2.86;
    slash.position.y=1.14+0.46*Math.cos(Math.PI*u);
    slash.rotation.set(Math.PI/2,0.37*Math.sin(6*u),u*3.8);
    slash.scale.setScalar(spin?2.5:1.25);
    slash.material.color.set(action==='fury'?0xff6b1b:spin?0x60deff:0xffdc90).multiplyScalar(3);
    slash.material.opacity=swing*0.77;
  }
  return {play,update};
}
