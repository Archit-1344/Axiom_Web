import {doorway} from './doors.js';
import * as THREE from 'three';
import {kit,stone,cedar,slate,ink,brass,lamp,jade,point,stoneMaps} from './architecture.js';
import {buildVillager,animateFace} from './characters.js';
import {poseActor} from './rig.js';

const ember=new THREE.MeshStandardMaterial({color:0xffad36,emissive:0xff4607,emissiveIntensity:3.4});
const steel=new THREE.MeshStandardMaterial({color:0x859aa3,metalness:0.57,roughness:0.31});
const smokeShape=new THREE.IcosahedronGeometry(1,1);
const soot=new THREE.MeshBasicMaterial({color:0x9e9593,transparent:true,opacity:0.18,depthWrite:false});
export function dwarf(x,z,working=true){
  const {group}=buildVillager({name:'ELDER',smith:true,robe:0x7e3828,accent:0xb17c46,apron:true,prop:working?'hammer':undefined,build:1.52,scale:0.71});
  group.position.set(x,0,z);
  return group;
}
// Place the same workshop in local coordinates in each settlement.
export function buildForge(root,x,z,style,block){
  const k=kit(root), tile=[jade,slate,jade,cedar][style];
  const plaster=new THREE.MeshStandardMaterial({...stoneMaps,color:[0xe2d1a8,0x8d766b,0xdcdba8,0xcdb79a][style]});
  function wall(u,v,w,d){
    k.cube(plaster,x+u,2.31,z+v,w,4.65,d);
    k.cube(stone,x+u,0.41,z+v,w+0.09,0.88,d+0.09);
    block(x+u,z+v,w,d,4.7);
  }
  doorway(root,x,z+5.55,4.4,4.62,0,10.55,12);
  wall(0,-5,12,0.36);
  k.cube(stone,x,-0.19,z,12,0.41,10);
  for(let i=-5;i<=5;i++) k.cube(ink,x+i,0.022,z,0.031,0.012,10);
  for(const s of [-1,1]){
    wall(s*5.91,0,0.36,10);
    wall(s*4.24,5,3.6,0.32);
    for(const u of [2.39,5.93]){
      k.cube(cedar,x+s*u,2.42,z+5.22,0.38,4.86,0.49);
      k.cube(brass,x+s*u,3.96,z+5.22,0.43,0.15,0.54);
    }
    for(const v of [-4.91,-2,1.8,4.96]) k.cube(cedar,x+s*5.94,2.32,z+v,0.55,4.68,0.31);
    k.cube(tile,x+s*3.47,5.82,z,7.86,0.34,12.7,[0,0,-s*0.415]);
    k.cube(cedar,x+s*3.47,5.83,z+6.32,8.03,0.42,0.37,[0,0,-s*0.415]);
    k.cube(brass,x+s*3.47,5.89,z+6.52,8.1,0.074,0.07,[0,0,-s*0.415]);
    k.lantern(x+s*2.49,3.32,z+5.77,0.87);
    k.cube(lamp,x+s*4.14,2.36,z+5.19,2.26,1.63,0.13);
    for(let i=-1;i<=1;i++) k.cube(cedar,x+s*4.14+i*0.78,2.36,z+5.29,0.12,1.81,0.13);
    k.cube(cedar,x+s*4.14,2.39,z+5.32,2.5,0.14,0.13);
    for(const v of [-5,5])k.beam(cedar,point(x,7.22,z+v),point(x+s*6,4.63,z+v),0.18);
  }
  for(let j=0;j<13;j++) for(const s of [-1,1]) k.cube(cedar,x,4.63+j*0.2,z+s*5,12-j*0.89,0.21,0.36);
  k.cube(ink,x,4.81,z+5.36,5.44,1.27,0.26);
  for(const s of [-1,1]) k.cube(brass,x,4.84,z+5.55,0.17,2.34,0.11,[0,0,s*1.18]);
  k.cube(cedar,x,7.43,z,0.33,0.33,13.26);
  k.cube(stone,x+2,4.65,z-3.52,2.12,9.4,2.24);
  k.cube(ink,x+2,9.34,z-3.52,2.48,0.47,2.56);
  k.cube(ink,x+2,1.42,z-2.36,2.72,2.8,0.5);
  for(let i=-4;i<=4;i++) k.emit(k.ball,ember,x+2+i*0.25,1.31,z-2.04,0.18,0.44+0.24*Math.cos(4*i),0.21);
  for(const y of [0.66,2.56]) k.cube(stone,x+2,y,z-2.31,3.23,0.45,1.47);
  block(x+2,z-3.1,3.1,3,9);
  k.cube(cedar,x-3.9,0.74,z-3.33,3.2,1.48,1.46);
  block(x-3.9,z-3.33,3.2,1.46,1.5);
  for(let j=0;j<6;j++){
    k.cube(steel,x-5+j*0.45,2.21,z-3.24,0.1,1.42,0.07);
    k.cube(brass,x-5+j*0.45,2.91,z-3.24,0.36,0.07,0.09);
    k.pole(cedar,x-5+j*0.45,3.08,z-3.24,0.041,0.35);
  }
  k.pole(cedar,x+2,0.32,z+0.87,0.53,0.64);
  k.cube(ink,x+2,0.78,z+0.87,0.61,0.43,0.58);
  k.cube(steel,x+2,1,z+0.87,1.65,0.18,0.74);
  k.cube(ember,x+2,1.13,z+0.87,1.5,0.055,0.127);
  block(x+2,z+0.45,1.75,1.73,1.42);
  k.finish();
  const worker=dwarf(x+1.52,z+0.09);
  const glow=new THREE.PointLight(0xff873c,16,10);
  glow.position.set(x+2,2,z-1.26);
  root.add(worker,glow);
  const arm=worker.getObjectByName('Shoulder.L'),elbow=worker.getObjectByName('Elbow.L');
  const smoke=new THREE.InstancedMesh(smokeShape,soot,15),sparks=new THREE.InstancedMesh(smokeShape,ember,16);
  smoke.frustumCulled=sparks.frustumCulled=false;
  root.add(smoke,sparks);
  const dummy=new THREE.Object3D();
  function update(time,dt){
    const u=time*1.12%1;
    const lift=Math.sin(Math.PI*u)**2;
    poseActor(worker,time,dt);
    animateFace(worker,time,false);
    arm.rotation.x=-1.32-1.21*lift;
    elbow.rotation.x=-0.18-0.47*lift;
    worker.getObjectByName('Wrist.L').rotation.x=3.35-0.65*lift;
    glow.intensity=12+3*Math.sin(time*13)+14*(1-u)**10;
    for(let i=0;i<15;i++){
      const f=(time/5+i/15)%1;
      dummy.position.set(x+2+3*f+Math.sin(time+8*f)*f,9.46+f*9,z-3.52+0.94*Math.cos(11*f));
      dummy.scale.setScalar((0.5+1.17*f)*(1-THREE.MathUtils.smoothstep(f,0.76,1)));
      dummy.updateMatrix();
      smoke.setMatrixAt(i,dummy.matrix);
    }
    for(let i=0;i<16;i++){
      dummy.position.set(x+2+Math.cos(9*i)*u*2,1.15+(4+i%4)*u-11*u*u,z+0.87+Math.sin(9*i)*u*2);
      dummy.scale.setScalar(0.033*Math.max(0,1-u*2));
      dummy.updateMatrix();
      sparks.setMatrixAt(i,dummy.matrix);
    }
    smoke.instanceMatrix.needsUpdate=sparks.instanceMatrix.needsUpdate=true;
  }
  return update;
}
