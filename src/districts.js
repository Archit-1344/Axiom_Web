import * as THREE from 'three';
import {kit,point,roof,cedar,ink,brass,jade,vermilion,stone,lamp} from './architecture.js';
import {createSoilMaps} from './surfaces.js';
import {reflect} from './market.js';

const finish=(pattern,color,roughness,metalness=0)=>new THREE.MeshStandardMaterial({
  ...createSoilMaps(pattern),color,roughness,metalness
});
const basalt=finish('basalt',0x504350,0.89);
const salt=finish('salt',0xf5e2b5,0.8);
const glaze=finish('celadon',0x409584,0.29,0.19);
const linen=finish('thatch',0xe1c58e,0.95);
const beacon=new THREE.MeshStandardMaterial({color:0xb5f9ff,emissive:0x36beff,emissiveIntensity:3});
const iron=finish('basalt',0x524749,0.48,0.72);


function terrace(parent,k,block,archive){
  roof(parent,k,0,4.4,5.3,3.65,2.28,2.05,0.16,jade);
  for(const side of [-1,1]){
    for(const z of [-2.55,2.55]){
      k.pole(vermilion,side*3.76,2.15,z,0.19,4.3);
      for(const y of [0.23,3.93])k.pole(brass,side*3.76,y,z,0.25,0.24);
      block(side*3.76,z,0.53,0.53,4.3);
    }
    k.lantern(side*2.73,3.68,2.67,0.86);
    k.cube(cedar,0,4.09,side*2.55,8.6,0.31,0.37);
    if(archive){
      k.cube(cedar,side*2.4,1.69,-2,2.2,3.4,0.72);
      block(side*2.4,-2,2.2,0.75,3.4);
      for(let j=0;j<5;j++)for(let i=-3;i<=3;i++){
        const x=side*2.4+i*0.29,y=0.37+j*0.61;
        k.pole(linen,x,y,-1.59,0.121,0.49);
        k.pole(jade,x,y,-1.59,0.126,0.081);
      }
    }else if(side===1){
      for(let row=0;row<3;row++){
        const z=-2.5+row*1.4;
        let prev=point(-3.8,3.9,z);
        for(let i=-8;i<=8;i++){
          const x=i*0.434,y=3.07+0.058*x*x;
          const next=point(x,y,z);
          k.beam(brass,prev,next,0.016);
          k.cube((i+row)%3?linen:vermilion,x,y-0.29,z,0.21,0.58,0.023,[0.22,0,0.12*Math.sin(i)]);
          k.cube(ink,x,y-0.26,z-0.027,0.029,0.19,0.024);
          prev=next;
        }
        k.beam(brass,prev,point(3.8,3.9,z),0.016);
      }
    }
  }
  k.pole(glaze,0,0.56,0,0.86,1.1);
  k.pole(brass,0,1.12,0,0.96,0.084);
  k.emit(k.ring,glaze,0,1.81,0,0.63,0.63,0.9);
}

function works(k,block,press){
  for(const s of [-1,1]){
    const x=s*3.6;
    for(let i=0;i<9;i++){
      k.pole(i%3===0?iron:basalt,x,0.44+i*0.88,-1.8,1.28-i*0.067,0.87);
    }
    block(x,-1.8,2.42,2.42,8);
    k.pole(brass,x,7.73,-1.8,0.895,0.15);
    k.pole(lamp,x,7.96,-1.8,0.53,0.17);
    for(let j=0;j<4;j++){
      k.cube(iron,s*3.56,0.4+j*0.42,1.86,1.6-j*0.29,0.39,1.21);
      k.cube(brass,s*3.56,0.4+j*0.42,2.48,0.07,0.34,0.026);
    }
    block(s*3.56,1.86,1.65,1.26,2);
    k.beam(iron,point(x,5.7,-1.8),point(s*1.39,3.88,0),0.149);
    k.cube(vermilion,x,4.5,-0.71,0.98,2.5,0.07);
    k.emit(k.ring,brass,x,4.58,-0.66,0.39,0.39,0.5);
  }
  if(press){
    for(const s of [-1,1])k.pole(iron,s*0.77,2,0,0.149,4);
    k.cube(basalt,0,3.9,0,2.28,0.49,1.62);
    k.pole(brass,0,2.96,0,0.28,1.52);
    k.cube(iron,0,2.21,0,1.35,0.23,1.15);
    k.cube(iron,0,0.69,0,1.94,1.4,1.43);
    for(let i=-2;i<=2;i++)k.emit(k.ring,brass,i*0.32,1.51,0,0.17,0.17,0.34);
  }else{
    for(let i=0;i<5;i++)k.pole(i%2?iron:basalt,0,0.17+i*0.32,0,1.23-i*0.11,0.32);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      k.beam(brass,point(0,1,0),point(Math.sin(a),2.1,Math.cos(a)),0.053);
    }
  }
}

function harbour(k,block,garden){
  for(const s of [-1,1]){
    for(const z of [-2.3,2.3]){
      k.pole(cedar,3.8*s,2.31,z,0.133,4.62);
      block(3.8*s,z,0.34,0.34,4.6);
      k.pole(brass,3.8*s,4.6,z,0.19,0.22);
    }
    k.lantern(3.8*s,3.4,2.55,0.74);
    if(garden){
      k.pole(cedar,3.8*s,5.98,-2.3,0.073,3.55);
      for(let i=0;i<3;i++){
        const y=7.36-0.78*i;
        k.cube([vermilion,glaze,linen][i],3.8*s+0.65,y,-2.3,1.3,0.52,0.048,[0,0,-0.12]);
        k.cube(brass,4*s+0.23,y,-2.26,0.09,0.47,0.04);
      }
    }
    for(let j=0;j<12;j++){
      const x=s*(1.8+0.68*(j%3)),z=-2.8+Math.floor(j/3)*0.72;
      if(garden){
        k.pole(salt,x,0.27,z,0.344,0.58);
        for(let n=0;n<5;n++){
          const a=n*1.26;
          k.emit(k.ball,jade,x+0.22*Math.cos(a),0.91,z+0.22*Math.sin(a),0.072,0.74,0.112,[0.35,a,0.34]);
        }
        k.emit(k.gem,linen,x,1.51,z,0.169,0.29,0.169);
      }else{
        k.pole(cedar,x,0.42,z,0.312,0.83);
        for(const y of [0.12,0.71])k.pole(ink,x,y,z,0.323,0.061);
        k.emit(k.ball,salt,x,0.83,z,0.28,0.19,0.28);
      }
    }
    block(2.48*s,-1.72,2.05,2.93,1.4);
  }
  for(let i=-9;i<=9;i++){
    const x=i*0.42;
    k.cube(i%3?glaze:linen,x,3.68+x*x*0.06,0,0.47,0.064,5.18,[0,0,Math.atan(x*0.12)]);
  }
  k.pole(salt,0,0.66,0,0.82,1.32);
  k.pole(brass,0,1.36,0,0.89,0.08);
  k.emit(k.ring,brass,0,2.16,0,0.76,0.76,1.67);
  k.emit(k.ring,glaze,0,2.16,0,0.59,0.59,1.34,[0,0.59,0]);
}

function landmark(root,id,path,index,block){
  const group=new THREE.Group();
  group.name=path.site;
  group.position.set(path.x,0,path.z);
  root.add(group);
  const k=kit(group);
  const solid=(x,z,w,d,h)=>block(path.x+x,path.z+z,w,d,h);
  solid(0,0,2.04,1.74,2);
  const tile=[glaze,basalt,salt][id];
  for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++){
    k.cube(tile,i,-0.057,j,0.983,0.132,0.982,0,(i+j)%2?0xe7ded0:0xffffff);
  }
  if(id===0)terrace(group,k,solid,index===1);
  if(id===1)works(k,solid,index===1);
  if(id===2)harbour(k,solid,index===1);
  k.finish();
  const outcome=new THREE.Group();
  group.add(outcome);
  const lights=kit(outcome);
  const glow=new THREE.PointLight(id===2?0x65cbff:0xffa653,id===1?18:12,9,1.8);
  glow.position.set(0,2.64,1.07);
  outcome.add(glow);
  if(id===1){
    for(let i=-3;i<=3;i++)lights.emit(lights.tip,lamp,i*0.19,1.85,0,0.26,index?0.47:3.5-0.58*Math.abs(i),0.28);
  }else{
    lights.emit(lights.gem,id===2?beacon:lamp,0,id?2.16:1.81,0,0.35,0.55,0.35);
    for(let i=-3;i<=3;i++)lights.lantern(i,2.98-0.29*Math.cos(i),2.45,0.5);
  }
  lights.finish();
  outcome.visible=false;
  return outcome;
}

export function buildDistrict(root,id,story,block){
  const outcomes=story.paths.map((path,i)=>landmark(root,id,path,i,block));
  const k=kit(root);
  // Gem waymarkers repeat the colour of the local seal.
  const seal=new THREE.MeshStandardMaterial({color:story.color,emissive:story.color,emissiveIntensity:0.52});
  for(const path of story.paths){
    for(const s of [-1,1]){
      k.pole(cedar,path.x+s*2.3,1.13,path.z+4.1,0.076,2.26);
      k.emit(k.gem,seal,path.x+s*2.3,2.39,path.z+4.1,0.123,0.29,0.123);
      block(path.x+s*2.3,path.z+4.1,0.18,0.18,2.5);
    }
  }
  if(id===0){
    reflect(root,148,17,-1.237,30,true);
    for(let i=-10;i<=10;i++){
      k.cube(stone,i,0.001,-70,0.99,0.02,3.55);
      if(i%2===0)k.cube(brass,i,0.015,-70,0.19,0.019,0.19,Math.PI/4);
    }
    reflect(root,20.9,3.51,0.014,-70);
  }
  if(id===1){
    for(let i=-3;i<=3;i++)for(let j=-8;j<=8;j++){
      k.cube(basalt,i,-0.051,11+j,0.973,0.1,0.973);
      if(Math.abs(i)===3)k.cube(brass,i,0.005,11+j,0.07,0.013,0.998);
    }
    reflect(root,7,17,0.002,11);
  }
  k.finish();
  return choice=>{outcomes[choice].visible=true;};
}
