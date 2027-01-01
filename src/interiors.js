import * as THREE from 'three';
import { brass, cedar, ink, lamp, stone, timberMaps, stoneMaps } from './architecture.js';

const fabric = color => new THREE.MeshStandardMaterial({ color, ...stoneMaps, roughness: 0.93 });
export const linen = fabric(0xffebc7);
export const quilts = [0x944238,0x42706b,0x414869,0xb07835].map(fabric);
export const oak = new THREE.MeshStandardMaterial({ ...timberMaps, color:0xb98352 });
const crockery = new THREE.MeshStandardMaterial({ color:0xc0d6cc, roughness:0.24 });
const loaf = fabric(0xcf8435);

// Place furnishing and collision volumes from the same local dimensions.
// All rooms are aligned to quarter turns.
export function room(k,block,x,z,yaw=0,floor=0) {
  const c=Math.round(Math.cos(yaw)), s=Math.round(Math.sin(yaw));
  const pos=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
  function solid(u,v,w,d,h) {
    const [px,pz]=pos(u,v);
    block(px,pz,Math.abs(c)?w:d,Math.abs(c)?d:w,h);
  }
  function box(mat,u,y,v,w,h,d,tilt=0) {
    const [px,pz]=pos(u,v);
    k.cube(mat,px,floor+y,pz,w,h,d,[0,yaw,tilt]);
  }
  function ball(mat,u,y,v,w,h,d) {
    const [px,pz]=pos(u,v);
    k.emit(k.ball,mat,px,y+floor,pz,w,h,d,yaw);
  }
  function pot(mat,u,y,v,r,h) {
    const [px,pz]=pos(u,v);
    k.pole(mat,px,floor+y,pz,r,h);
  }
  function lantern(u,y,v) {
    const [px,pz]=pos(u,v);
    k.lantern(px,floor+y,pz,0.64);
  }
  function bed(u,v,cover) {
    solid(u,v,1.74,3,1.4);
    box(cedar,u,0.36,v,1.72,0.38,3);
    box(linen,u,0.62,v,1.61,0.26,2.88);
    box(cover,u,0.74,v+0.39,1.7,0.18,2.15);
    box(linen,u,0.85,v-0.52,1.69,0.08,0.25);
    ball(linen,u,0.81,v-1,0.67,0.17,0.39);
    box(oak,u,0.87,v-1.46,1.77,1.15,0.12);
    for (const side of [-1,1]) {
      box(cedar,u+side*0.8,0.72,v-1.46,0.15,1.56,0.16);
      pot(brass,u+side*0.8,1.55,v-1.46,0.1,0.1);
      box(cedar,u+side*0.8,0.36,v+1.4,0.13,0.75,0.15);
    }
  }
  function table(u,v,w,d,meal=true) {
    solid(u,v,w,d,1.2);
    box(oak,u,1.04,v,w,0.15,d);
    for (const a of [-1,1]) for (const b of [-1,1]) {
      box(cedar,u+a*(w/2-0.14),0.5,v+b*(d/2-0.14),0.14,1,0.14);
    }
    if (meal) {
      for (const a of [-1,1]) {
        pot(crockery,u+a*w*0.26,1.15,v,0.28,0.07);
        ball(loaf,u+a*w*0.26,1.24,v,0.21,0.12,0.15);
        pot(crockery,u+a*w*0.26,1.26,v-0.39,0.11,0.28);
      }
    } else {
      box(quilts[1],u,1.16,v,0.85,0.08,0.66);
      for (const a of [-1,1]) box(linen,u+0.19*a,1.23,v,0.38,0.078,0.57,a*0.11);
      pot(ink,u+0.72,1.22,v,0.11,0.19);
    }
    pot(brass,u-w*0.41,1.22,v+0.28,0.09,0.24);
    pot(linen,u-w*0.41,1.49,v+0.28,0.06,0.31);
    ball(lamp,u-w*0.41,1.72,v+0.28,0.052,0.12,0.052);
  }
  function shelves(u,v,books) {
    solid(u,v,2.25,0.66,2.86);
    box(cedar,u,1.42,v-0.27,2.25,2.84,0.13);
    for (const a of [-1,1]) box(cedar,u+a*1.07,1.42,v,0.13,2.84,0.62);
    for (let j=0;j<5;j++) {
      const y=0.17+j*0.65;
      box(oak,u,y,v,2.23,0.084,0.66);
      if (j===4) continue;
      if (books) {
        for (let i=0;i<9;i++) {
          const h=0.36+0.17*Math.abs(Math.sin(i+j));
          box(quilts[(i+j)%4],u-0.86+i*0.21,y+h/2+0.05,v,0.19,h,0.43);
          box(brass,u-0.86+i*0.21,y+0.16,v+0.22,0.16,0.022,0.012);
        }
      } else for (let i=-1;i<=1;i++) {
        pot((i+j)%2?crockery:quilts[3],u+i*0.61,y+0.24,v,0.2,0.39);
        pot(cedar,u+i*0.61,y+0.45,v,0.16,0.08);
      }
    }
  }
  function hearth(u,v) {
    solid(u,v,1.91,1.28,3.8);
    box(stone,u,2.62,v-0.25,1.57,2.63,0.75);
    box(ink,u,0.8,v-0.04,1.77,1.63,0.77);
    for (const a of [-1,1]) box(stone,u+a*0.79,0.77,v+0.16,0.35,1.59,1.11);
    box(stone,u,0.11,v+0.19,1.93,0.29,1.27);
    box(oak,u,1.6,v+0.18,2.14,0.17,1.24);
    for (let i=-2;i<=2;i++) ball(lamp,u+i*0.214,0.48,v+0.45,0.143,0.19+(i%2===0?0.15:0),0.12);
    pot(ink,u,0.93,v+0.47,0.41,0.38);
  }
  return {pos,box,solid,bed,table,shelves,hearth,ball,pot,lantern};
}

export function furnishCottage(k,block,x,z,yaw,index) {
  const r=room(k,block,x,z,yaw);
  const cover=quilts[index%4], side=index%2?1:-1;
  r.box(stone,0,-0.19,0,8.18,0.28,7.16);
  for (let j=-6;j<=6;j++) r.box(oak,0,-0.036,j*0.532,7.92,0.07,0.52);
  r.box(cover,0,0.014,0,2.28,0.03,4.27);
  for (const s of [-1,1]) {
    r.box(linen,s*1.02,0.034,0,0.04,0.018,4.14);
    r.box(linen,0,0.034,s*2,2.11,0.018,0.054);
    r.box(cedar,0,3.57,s*2,7.98,0.27,0.19);
    r.box(lamp,s*2.58,2.18,3.24,1.38,1.36,0.07);
    for (const i of [-1,0,1]) r.box(cedar,s*2.58+i*0.59,2.18,3.17,0.076,1.48,0.1);
    r.box(cedar,s*2.58,2.18,3.16,1.44,0.09,0.11);
  }
  r.bed(side*2.65,-1.51,cover);
  r.hearth(-side*2.54,-2.59);
  r.shelves(0,-2.93,index%3===1);
  r.table(-side*2.54,1.08,2.11,1.22,index!==20 && index%3!==1);
  r.box(cedar,-side*2.54,0.4,2.28,1.73,0.67,0.45);
  r.solid(-side*2.54,2.28,1.73,0.45,0.78);
  r.box(cedar,side*2.83,0.43,1.51,1.63,0.89,0.94);
  r.solid(side*2.83,1.51,1.63,0.94,0.93);
  for (const a of [-1,1]) r.box(brass,side*2.83+a*0.57,0.46,1.51,0.08,0.93,0.98);
  r.lantern(0,3.25,0);
  r.pot(ink,0,3.71,0,0.026,0.56);
}
