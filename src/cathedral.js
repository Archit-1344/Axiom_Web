import * as THREE from 'three';
import { point, ink, brass, stone, slate, cedar, lamp, stoneMaps } from './architecture.js';
import { createSoilMaps } from './surfaces.js';

export const altarZ = -74;
export const crossingZ = -49;
const ashlar = createSoilMaps('ashlar');
const marble = new THREE.MeshStandardMaterial({ ...stoneMaps, color: 0xc9bfa7, roughness: 0.44 });
const carpet = new THREE.MeshStandardMaterial({ ...stoneMaps, color: 0x832435 });
const bindings = [0x843c26,0x293d52,0x39594c,0x8b6434].map(color =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));

// Each course has the same physical size across the towers, nave and buttresses.
const masonry = new Map();
function blocks(w,h) {
  const key = w + '/' + h;
  if (!masonry.has(key)) {
    const maps = {};
    for (const [name, source] of Object.entries(ashlar)) {
      maps[name] = source.clone();
      maps[name].repeat.set(w/5,h/5);
    }
    masonry.set(key, new THREE.MeshStandardMaterial({ ...maps, color: 0xcfc1aa, roughness: 0.93 }));
  }
  return masonry.get(key);
}

function roseGlass() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext('2d');
  ctx.translate(384,384);
  ctx.fillStyle = '#102338';
  ctx.beginPath();
  ctx.arc(0,0,382,0,2*Math.PI);
  ctx.fill();
  const palette = ['#49c5ce','#224986','#ffc572','#a33052','#788fd2','#f58546'];
  for (let i=0; i<18; i++) {
    ctx.rotate(Math.PI/9);
    for (const [radius, length, width, color] of [
      [110,60,14, i%2 ? 2 : 5], [237,84,29,i%2 ? 0 : 4], [236,56,16,i%2 ? 1 : 3],
      [342,23,39,i%2 ? 3 : 2]
    ]) {
      ctx.fillStyle = palette[color];
      ctx.beginPath();
      ctx.ellipse(0,radius,width,length,0,0,2*Math.PI);
      ctx.fill();
    }
  }
  ctx.strokeStyle = '#ffda8a';
  ctx.lineWidth = 5;
  for (const r of [47,149,312,373]) {
    ctx.beginPath();
    ctx.arc(0,0,r,0,Math.PI*2);
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 1.65 });
}

export function arch(k, x, z, radius, spring, rise, yaw = 0) {
  const at = (u,y) => point(x+u*Math.cos(yaw), y, z-u*Math.sin(yaw));
  for (const s of [-1,1]) {
    let last = at(s*radius, spring);
    for (let i=1; i<=12; i++) {
      const a = i * Math.PI/24;
      const next = at(s*radius*(1-Math.sin(a)**2), spring + rise*Math.sin(a)*(1.38-0.38*Math.sin(a)));
      k.beam(marble,last,next,0.29);
      const trim = point(0,-0.29,0);
      k.beam(brass,last.clone().add(trim),next.clone().add(trim),0.056);
      last = next;
    }
  }
}

export function buildCathedral(root, k, block, glass, inspect) {
  const rose = roseGlass();
  const disc = new THREE.CircleGeometry(1,72);
  function window(x,y,z,r,ry=0) {
    k.emit(disc,rose,x,y,z,r,r,1,ry);
    k.emit(k.ring,brass,x,y,z,r,r,r,ry);
  }
  function wall(x,z,w,d,h=17) {
    k.cube(blocks(Math.max(w,d),h),x,h/2,z,w,h,d);
    block(x,z,w,d,h);
  }
  // Open crossing between the archives and the east road.
  k.cube(stone,0,-0.2,-49,37,0.34,61);
  for (let i=-9;i<=9;i++) {
    for (let j=0;j<30;j++) {
      k.cube(marble,i*1.91,-0.06,-20-j*2,1.894,0.12,1.98,0,
        (i+j)%2 ? 0xbebfc8 : 0xe4ddce);
    }
  }
  k.cube(carpet,0,0.02,-46,5.6,0.035,56);
  wall(0,-79,37,1);
  k.cube(ink,0,17.1,-49,37,0.48,61);
  for (const s of [-1,1]) {
    k.cube(brass,s*2.56,0.043,-46,0.08,0.02,56);
    k.cube(slate,s*9.55,20.1,-49,20.5,0.48,63,[0,0,-s*0.335]);
    wall(s*11.5,-19,14,1);
    wall(s*18,-32,1,26,7.86);
    wall(s*18,-66,1,26);
    k.cube(blocks(8,10),s*18,12,-49,1,10,8);
    arch(k,s*18,-49,4,4,3,Math.PI/2);
    for (let j=0;j<8;j++) {
      const z = -21-j*8;
      const x = s*8.6;
      const underLoft=j<3;
      const columnHeight=underLoft?7.68:10.2;
      k.pole(marble,x,columnHeight/2,z,0.61,columnHeight);
      block(x,z,1.35,1.35,columnHeight);
      for (const y of [0.42,columnHeight-0.78,columnHeight-0.32]) {
        k.pole(ink,x,y,z,0.9,0.45);
        k.pole(brass,x,y+0.26,z,0.94,0.09);
      }
      if (!underLoft) {
        if (s===1) arch(k,0,z,8.6,10.2,6.5);
        arch(k,s*13.1,z,4.45,10.2,3.45);
      }
      if (j===7) continue;
      if (!underLoft) arch(k,x,z-4,4,10.2,3.45,Math.PI/2);
      if (underLoft) {
        k.cube(cedar,s*17.44,3.79,z,0.66,7.58,0.94);
        // The west beam and brace stop at the stairwell.
        const stairBay=s===-1 && z===-37;
        if(stairBay){
          k.cube(cedar,-5,7.38,z,10,0.42,0.52);
          k.cube(cedar,-15.6,7.38,z,3.2,0.42,0.52);
        }else k.cube(cedar,s*8.6,7.38,z,17.2,0.42,0.52);
        for (const side of [-1,1]) {
          if(stairBay && side<0)continue;
          k.beam(cedar,point(x,5.34,z),point(x+side*2.9,7.39,z),0.18);
        }
        continue;
      }
      k.cube(stone,s*17.44,7,z,0.72,14,0.94);
      k.cube(stone,s*18.8,6,z,1.6,12,1.22);
      block(s*18.8,z,1.6,1.22,12);
      if (j===3) continue;
      window(s*17.35,10,z-4,2.47,-s*Math.PI/2);
      for (const dir of [-1,0,1]) {
        k.cube(glass[dir+1],s*17.38,5.44,z-4+dir*1.45,0.12,3.8,1.18);
        k.cube(brass,s*17.28,5.44,z-4+dir*1.45,0.12,3.84,0.055);
      }
      if (j===6) {
        k.cube(carpet,x,6.41,z+0.88,2.81,8.2,0.09);
        k.cube(brass,x,10.56,z+0.89,3.48,0.15,0.16);
        k.emit(k.ring,brass,x,6.41,z+1,0.89,0.89,0.89);
        k.cube(brass,x,6.28,z+1,0.12,3.28,0.12);
        k.cube(brass,x,6.82,z+1,1.28,0.12,0.12);
        for (const dir of [-1,1]) k.cube(brass,x+dir*1.29,6.41,z+0.96,0.05,8.21,0.05);
        continue;
      }
      const seat = s*5.49;
      k.cube(cedar,seat,0.61,z-4,4.52,0.21,1.05);
      k.cube(cedar,seat,0.76,z-3.55,4.52,1.52,0.18);
      for (const side of [-1,1]) k.cube(cedar,seat+side*2.16,0.51,z-4,0.23,1,1.08);
      block(seat,z-4,4.52,1.12,1.5);
    }
    for (let i=0;i<4;i++) {
      const z = -30-11*i;
      k.pole(ink,s*6.4,z>-44?6.4:11,z,0.04,z>-44?2.44:11.7);
      k.lantern(s*6.4,4.65,z,1.32);
    }
  }
  k.cube(blocks(9,5),0,14.5,-19,9,5,1);
  arch(k,0,-18.3,4.5,4.1,3.2);
  arch(k,0,-13.84,4.1,4.12,3.09);
  window(0,15.04,-13.94,1.33);
  window(0,21.02,-17.94,1.58);
  k.cube(brass,0,4.59,-77.8,0.38,6.8,0.34);
  k.cube(brass,0,5.98,-77.8,3.9,0.36,0.34);
  k.cube(cedar,0,0.66,-76.7,11.4,1.37,2.1);
  k.cube(carpet,0,0.68,-75.61,3.24,1.36,0.09);
  k.cube(brass,0,0.75,-75.53,0.082,0.91,0.08);
  k.cube(brass,0,0.89,-75.53,0.62,0.082,0.08);
  block(0,-76.7,11.4,2.1,1.4);
  for (const s of [-1,1]) for (let j=0;j<6;j++) {
    k.pole(lamp,s*(1.61+j*0.61),1.73,-76.45,0.086,0.8);
  }
  window(0,10.1,-78.34,5.65);
  for (const z of [-49,-64]) {
    k.emit(k.ring,brass,0,7.32,z,2.25,2.25,2.25,[Math.PI/2,0,0]);
    for (let i=0;i<12;i++) {
      const a = i*Math.PI/6;
      const x=2.25*Math.sin(a), pz=z+2.25*Math.cos(a);
      k.pole(lamp,x,7.64,pz,0.105,0.58);
      if (i%3===0) k.beam(ink,point(x,7.32,pz),point(0,16.9,z),0.042);
    }
  }
  for (let i=-1;i<=1;i++) {
    const x=i*3.7;
    k.pole(ink,x,0.72,altarZ,0.76,1.44);
    for (const y of [0.16,1.42]) k.pole(brass,x,y,altarZ,0.87,0.21);
    k.emit(k.ring,brass,x,2.8,altarZ,1.14,1.14,1.14);
    block(x,altarZ,1.6,1.6,1.54);
  }

  // The public record shelves face the aisle. The last volume is missing.
  for (const z of [-29,-36,-60,-68]) {
    k.cube(cedar,-16.56,1.68,z,0.38,3.36,5);
    block(-16.28,z,1.18,5,3.45);
    for (let j=0;j<5;j++) {
      k.cube(cedar,-16.2,j*0.8+0.17,z,0.99,0.13,5);
      if (j===4) continue;
      for (let i=0;i<21;i++) {
        if ((i+j)%13===0) continue;
        k.cube(bindings[(i+3*j)%4],-16.08,j*0.8+0.51,z-2.2+i*0.22,0.55,0.56+0.1*Math.sin(i),0.19);
      }
    }
  }
  inspect(-14.9,-36,'SELECTION REGISTER', ['The ledger lists three villages. Beside each name, a different hand has written the number of beds to prepare.','The ink on today’s page has already dried.']);
  for (const z of [-33,-63]) {
    k.cube(ink,14.7,0.62,z,3.5,1.24,2.1);
    block(14.7,z,3.5,2.1,1.5);
    for (let i=0;i<16;i++) {
      const x=13.35+(i%6)*0.51, pz=z+Math.floor(i/6)*0.56-0.54;
      const h=0.4+0.21*Math.sin(i);
      k.pole(marble,x,1.24+h/2,pz,0.11,h);
      k.emit(k.gem,lamp,x,1.34+h,pz,0.07,0.16,0.07);
    }
  }
  inspect(14.7,-33,'VOTIVE TABLE',['A scrap of paper is pinned under a candle. “For my brother, on the road to the second village. May the light find him.”']);
  inspect(14.7,-63,'PILGRIM’S NOTE',['“Leave through the east arch between the pews. Follow the ruts to the well at Willowmere. The miller can mend a broken wheel.”']);
}
