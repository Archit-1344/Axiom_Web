import * as THREE from 'three';
import { oval, sweep, batchParts, leather, gold, silk } from './modeling.js';

const wool = new THREE.MeshStandardMaterial({ ...silk, color:0xf0e3c9, roughness:1 });
const dark = new THREE.MeshStandardMaterial({ color:0x382a25, roughness:0.8 });
const eye = new THREE.MeshStandardMaterial({ color:0x120e0a, roughness:0.16 });
const plumage = new THREE.MeshStandardMaterial({ ...silk, color:0xb2552d, roughness:0.86 });
const comb = new THREE.MeshStandardMaterial({ color:0xa5281a });

function pivot(parent,name,x,y,z) {
  const joint = new THREE.Group();
  joint.name=name;
  joint.position.set(x,y,z);
  parent.add(joint);
  return joint;
}

function sheep() {
  const animal=new THREE.Group();
  const torso=pivot(animal,'body',0,0.91,0);
  oval(torso,wool,0,0,0,0.51,0.53,0.85);
  for (let i=0;i<54;i++) {
    const a=i*2.4, z=i/27-1, radius=Math.sqrt(1-z*z);
    oval(torso,wool,0.43*radius*Math.cos(a),0.46*radius*Math.sin(a),z*0.77,0.16,0.16,0.19);
  }
  oval(torso,wool,0,-0.11,-0.84,0.14,0.26,0.14);
  const head=pivot(torso,'head',0,0.12,0.56);
  oval(head,dark,0,0.11,0.32,0.29,0.34,0.39);
  oval(head,dark,0,-0.04,0.59,0.2,0.19,0.24);
  oval(head,wool,0,0.34,0.28,0.34,0.2,0.35);
  for (const s of [-1,1]) {
    oval(head,dark,s*0.36,0.21,0.24,0.22,0.073,0.11).rotation.z=-s*0.46;
    oval(head,eye,s*0.22,0.18,0.53,0.054,0.053,0.06);
    oval(head,eye,s*0.082,0.01,0.802,0.027,0.018,0.015);
    for (const t of [-1,1]) {
      const leg=pivot(animal,'leg',s*0.265,0.72,t*0.51);
      sweep(leg,dark,[[0,0,0],[0,-0.37,-0.046*t],[0,-0.64,0]],[0.13,0.078,0.064]);
      oval(leg,leather,0,-0.649,0.025,0.084,0.074,0.114);
      oval(leg,wool,0,-0.06,0,0.142,0.23,0.17);
    }
  }
  batchParts(torso);
  batchParts(head);
  return animal;
}

function hen() {
  const animal=new THREE.Group();
  const torso=pivot(animal,'body',0,0.43,0);
  oval(torso,plumage,0,0,0,0.265,0.29,0.42);
  for (let j=-2;j<=2;j++) {
    oval(torso,dark,j*0.055,0.2,-0.36,0.064,0.31,0.081).rotation.x=-0.7+j*0.06;
  }
  const head=pivot(torso,'head',0,0.02,0.18);
  oval(head,plumage,0,0.17,0.09,0.155,0.29,0.15).rotation.x=0.29;
  oval(head,plumage,0,0.37,0.19,0.148,0.156,0.164);
  for (let j=0;j<3;j++) oval(head,comb,0,0.522,0.09+j*0.074,0.044,0.079,0.054);
  oval(head,comb,0,0.25,0.31,0.043,0.078,0.051);
  sweep(head,gold,[[0,0.35,0.29],[0,0.35,0.37],[0,0.32,0.48]],[0.062,0.049,0.003]);
  for (const s of [-1,1]) {
    oval(head,eye,s*0.128,0.395,0.25,0.029,0.029,0.028);
    oval(torso,plumage,s*0.198,0,-0.065,0.104,0.193,0.32).rotation.x=0.32;
    const leg=pivot(animal,'leg',s*0.11,0.29,0);
    oval(leg,gold,0,-0.137,0,0.027,0.15,0.026);
    for (const j of [-1,0,1]) oval(leg,gold,j*0.036,-0.27,0.053,0.017,0.019,0.094).rotation.y=j*0.47;
    batchParts(leg);
  }
  batchParts(torso);
  batchParts(head);
  return animal;
}

export function farmLife(parent,height) {
  const flock=[], ewe=sheep(), chicken=hen();
  function add(prototype,x,z,scale,radius) {
    const animal=prototype.clone();
    animal.scale.setScalar(scale);
    const legs=[];
    animal.traverse(p=>{ if (p.name==='leg') legs.push(p); });
    parent.add(animal);
    flock.push({animal,legs,head:animal.getObjectByName('head'),x,z,radius,phase:flock.length*2.4,
      grazing:prototype===ewe, angle:flock.length, stride:0});
  }
  for (let i=0;i<7;i++) add(ewe,174+i%3*4,-54+Math.floor(i/3)*5, i%3===1?0.68:1.08,1.77);
  add(ewe,116,-50,0.7,1.12);
  for (const [x,z] of [[112,17],[114,16],[110,15],[101,-48],[103,-46],[108,-111],[110,-108]]) {
    add(chicken,x,z,0.94,1.35);
  }
  return (time,delta,playerX,playerZ)=>{
    for (const pet of flock) {
      const {animal,legs,head,x,z,radius,phase,grazing}=pet;
      animal.visible=(playerX-x)**2+(playerZ-z)**2<68**2;
      if (!animal.visible) continue;
      const t=time+phase;
      const pace=THREE.MathUtils.smoothstep(Math.sin(t*0.7),0,0.62);
      const distance=delta*pace*(grazing?0.68:0.86);
      pet.angle+=distance/radius;
      pet.stride+=distance*(grazing?6:12)/animal.scale.x;
      const px=x+radius*Math.sin(pet.angle), pz=z+radius*Math.cos(pet.angle);
      animal.position.set(px,height(px,pz),pz);
      animal.rotation.y=pet.angle+Math.PI/2;
      const dip=grazing?1.35:2.54;
      head.rotation.x=(1-pace)*dip*(0.84+0.16*Math.sin(t*(grazing?3:8)));
      head.rotation.y=0.19*Math.sin(t*1.8);
      legs.forEach((leg,i)=>{
        const phaseOffset=(i===0 || i===3)?1:-1;
        leg.rotation.x=phaseOffset*pace*Math.sin(pet.stride)*0.49;
      });
    }
  };
}
