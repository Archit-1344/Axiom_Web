import { reflect } from './market.js';
import {stair} from './abbey.js';
import {doorway} from './doors.js';
import * as THREE from 'three';
import { kit, point, stone, stoneMaps, ink, cedar, brass, lamp, vermilion } from './architecture.js';
import { createSoilMaps } from './surfaces.js';
import { furnishCottage, room } from './interiors.js';
import { hub, mill, orchard, pasture, forge } from './valley.js';
import { buildForge } from './forge.js';

const thatch=new THREE.MeshStandardMaterial({ ...createSoilMaps('thatch'), color:0xc99852,roughness:1 });
const lime=new THREE.MeshStandardMaterial({ ...stoneMaps,color:0xf5dfb7,roughness:1 });
const shutter=new THREE.MeshStandardMaterial({color:0x345849,roughness:0.82});
const iron=new THREE.MeshStandardMaterial({color:0x45413e,metalness:0.53,roughness:0.55});
const fruit=new THREE.MeshStandardMaterial({roughness:0.72});
const endShape=new THREE.Shape();
endShape.moveTo(-4,0);
endShape.lineTo(4,0);
endShape.lineTo(0,2.45);
endShape.closePath();
const gable=new THREE.ExtrudeGeometry(endShape,{depth:0.22,bevelEnabled:false});

function cottage(root,k,block,x,z,angle,index) {
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const local=(u,v)=>[x+u*cos+v*sin,z-u*sin+v*cos];
  const box=(mat,u,y,v,w,h,d,tilt=0)=>{
    const [px,pz]=local(u,v);
    k.cube(mat,px,y,pz,w,h,d,[0,angle,tilt]);
  };
  const r=room(k,block,x,z,angle);
  function wall(u,v,w,d) {
    box(lime,u,1.92,v,w,3.94,d);
    r.solid(u,v,w,d,4);
    box(stone,u,0.19,v,w+0.05,0.44,d+0.05);
  }
  wall(0,-3.5,8,0.26);
  for (const side of [-1,1]) {
    wall(side*3.96,0,0.28,7);
    wall(side*2.55,3.5,2.9,0.31);
  }
  box(cedar,0,3.44,3.5,2.32,0.89,0.31);
  furnishCottage(k,block,x,z,angle,index);
  box(cedar,0,3.9,0,8.45,0.24,7.4);
  box(cedar,0,6.5,0,0.32,0.35,8.8);
  box(stone,2.49,5,-1.86,1,3.88,1.08);
  box(ink,2.49,6.99,-1.86,1.24,0.28,1.27);
  for (const s of [-1,1]) {
    const [gx,gz]=local(0,s===1?3.32:-3.54);
    k.emit(gable,lime,gx,3.99,gz,1,1,1,angle);
    box(thatch,s*2.37,5,0,5.73,0.41,8.6,-s*0.555);
    box(cedar,s*2.37,4.9,4.26,5.73,0.24,0.26,-s*0.555);
    for (const v of [-3.51,3.51]) {
      for (const offset of [1.14,3.97]) box(cedar,s*offset,2.26,v,0.22,3.57,0.26);
    }
    for (const y of [1.37,3.06]) box(cedar,s*2.58,y,3.62,2.81,0.14,0.23);
    box(ink,s*2.56,2.25,3.57,1.65,1.65,0.1);
    box(index%3 ? lamp : shutter,s*2.56,2.25,3.65,1.33,1.39,0.1);
    box(cedar,s*2.56,2.25,3.74,1.49,0.12,0.12);
    box(cedar,s*2.56,2.25,3.74,0.12,1.51,0.12);
    for (const v of [-2,0,2]) box(cedar,s*4,2.25,v,0.16,3.55,0.16);
    box(cedar,s*1.55,4.86,3.59,3.51,0.16,0.17,-s*0.55);
    box(cedar,s*2.6,2.14,-3.55,3.6,0.17,0.14,s*0.79);
  }
  doorway(root,...local(0,3.83),2.2,3,angle);
  box(cedar,0,4.93,3.58,0.19,2.39,0.16);
}

function sign(root,block,x,z,lines,yaw=0,portalWidth=0) {
  const canvas=document.createElement('canvas');
  canvas.width=768;
  canvas.height=lines.length*106;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#422d20';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle='#b9955a';
  ctx.lineWidth=6;
  ctx.strokeRect(7,7,754,canvas.height-14);
  ctx.font='bold 54px Georgia';
  ctx.fillStyle='#ffe4b5';
  ctx.textAlign='center';
  lines.forEach((line,i)=>ctx.fillText(line,384,i*106+72,710));
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const frame=new THREE.Group();
  frame.position.set(x,0,z);
  frame.rotation.y=yaw;
  root.add(frame);
  const width=portalWidth||4.8,height=0.68*lines.length;
  const y=portalWidth?4.75+height/2:2.56;
  const mount=kit(frame);
  mount.cube(cedar,0,y,0,width+0.12,height+0.12,0.18);
  for(const offset of portalWidth?[-width/2,width/2]:[0]){
    mount.pole(cedar,offset,y/2,0,0.105,y);
    mount.pole(brass,offset,y-height/2-0.15,0,0.125,0.12);
    block(x+offset*Math.cos(yaw),z-offset*Math.sin(yaw),0.24,0.24,y);
  }
  mount.finish();
  const face=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map}));
  face.position.set(0,y,0.094);
  frame.add(face);
}

const half=Math.PI/2;
export const homes=[
  [91,-62,0],[102,-66,half],[124,-66,-half],[137,-62,0],
  [89,-34,Math.PI],[98,-26,half],[127,-21,0],[146,-28,Math.PI],
  [96,-83,half],[126,-87,-half],[95,-111,half],[132,-117,-half],
  [92,-8,half],[129,-2,-half],[102,30,Math.PI],[139,29,Math.PI],
  [153,-65,0],[173,-67,0],[193,-46,-half],[191,-19,-half],
  [150,2,half],[182,10,-half]
];
export function homeAt(x,z,pad=0) {
  return homes.findIndex(([hx,hz,angle])=>{
    const sideways=Math.abs(Math.sin(angle))>0.5;
    return Math.abs(x-hx)<(sideways?3.5:4)+pad && Math.abs(z-hz)<(sideways?4:3.5)+pad;
  });
}

// The church orders three colours of wool. An unmarked fourth run dries
// alongside them, foreshadowing the erased seal at the Jade archive.
function dyeYard(root,k,block,inspect){
  const x=131,z=-54;
  const wool=new THREE.MeshStandardMaterial({...createSoilMaps('thatch'),roughness:1});
  for(const side of [-1,1]){
    k.pole(cedar,x+side*4,1.9,z-1,0.133,4);
    k.lantern(x+side*4,3.18,z-0.7,0.71);
    block(x+side*4,z-1,0.3,0.3,4);
    k.pole(cedar,x+side*3,0.53,z+0.59,0.65,1.2);
    for(const y of [0.14,0.93])k.pole(iron,x+side*3,y,z+0.59,0.68,0.1);
    block(x+side*3,z+0.59,1.36,1.36,1.2);
  }
  k.cube(cedar,x,3.57,z-1,8.4,0.14,0.17);
  const colours=[0x488d83,0xb9492e,0x376c97,0x4e395b];
  for(let i=0;i<4;i++){
    const u=x+1.89*(i-1.5);
    for(let j=-4;j<=4;j++){
      const v=z-1+0.065*Math.cos(j*1.5);
      k.cube(wool,u+j*0.179,2.38,v,0.211,2.39,0.06,0.48*Math.sin(j*1.5),colours[i]);
      k.cube(wool,u+j*0.179,1.34,v+0.012,0.211,0.063,0.075,0.48*Math.sin(j*1.5),0xffcf79);
    }
    if(i!==3)k.emit(k.ring,brass,u,2.48,z-0.87,0.37,0.37,0.6);
  }
  block(x,z-1,7.48,0.18,3.6);
  k.cube(stone,x,0.32,z+0.5,4.1,0.84,1.64);
  for(const side of [-1,1]){
    k.cube(stone,x,0.82,z+0.5+side*0.74,4.1,0.21,0.16);
    k.cube(stone,x+side*1.98,0.82,z+0.5,0.14,0.21,1.36);
  }
  block(x,z+0.5,4.1,1.64,0.94);
  k.cube(ink,x,0.78,z+0.5,3.84,0.04,1.36);
  reflect(root,3.82,1.32,0.805,z+0.5,true).position.x=x;
  inspect(x,z+1.4,'DYER’S MARKS',[
    'Three bolts of wool carry a seal each. The last bolt is still wet. Someone has picked the gold thread out of it.',
    'A receipt lies under the vat. “Church of AXIOM. Four colours, as every winter. Show only three at Selection.”'
  ]);
}

export function buildWillowmere(root,block,inspect) {
  const k=kit(root);
  homes.forEach(([x,z,angle],i)=>cottage(root,k,block,x,z,angle,i));

  dyeYard(root,k,block,inspect);
  const [hx,hz]=hub;
  // An open well with a suspended bucket marks the centre of the spokes.
  k.pole(ink,hx,0.34,hz,1.84,0.87);
  for (let j=0;j<3;j++) for (let i=0;i<16;i++) {
    const a=(i+0.5*(j%2))*Math.PI/8;
    k.cube(stone,hx+1.83*Math.sin(a),0.19+j*0.44,hz+1.83*Math.cos(a),0.69,0.41,0.46,a);
  }
  for (const s of [-1,1]) {
    k.pole(cedar,hx+1.87*s,2.12,hz,0.19,4.42);
    k.cube(thatch,hx+s*1.34,4.65,hz,3.08,0.31,4.6,[0,0,-s*0.42]);
  }
  k.cube(cedar,hx,3.89,hz,4.33,0.24,0.3);
  k.pole(cedar,hx,2.99,hz,0.035,1.87);
  k.pole(cedar,hx,1.86,hz,0.37,0.61);
  k.pole(iron,hx,2.1,hz,0.4,0.085);
  block(hx,hz,4.1,4.1,5.5);
  // Paired hoof marks from the pasture fade out at the bucket.
  for (let i=0;i<25;i++) {
    const x=hx+2.16+i*0.54;
    const z=hz+0.46*Math.sin(i*0.34)+(i%2?0.14:-0.14);
    for (const side of [-1,1]) {
      k.emit(k.ball,cedar,x,-0.083,z+side*0.042,0.091,0.009,0.035,side*0.17,0x856a56);
    }
  }
  for (let j=0;j<8;j++) {
    k.emit(k.ball,lime,hx+Math.sin(j)*0.045,2.32+j*0.031,hz+Math.cos(j)*0.04,0.063,0.056,0.068);
  }
  inspect(hx+2.1,hz,'WELL RIM',['A line of tiny hoofprints runs from the eastern lane to the bucket. A tuft of wool clings to the rope.']);
  for (const [x,z] of [[105,-57],[120,-40],[103,-42]]) {
    block(x,z,5.2,2.45,3.8);
    k.cube(cedar,x,0.55,z,5,1.22,2.25);
    for (const s of [-1,1]) k.pole(cedar,x+s*2.38,1.7,z,0.097,3.7);
    for (let j=-3;j<=3;j++) k.cube(j%2?lime:vermilion,x+j*0.8,3.48,z,0.8,0.13,3.28,[0.13,0,0]);
    for (let i=0;i<36;i++) {
      k.emit(k.ball,fruit,x-2.06+i%12*0.37,1.34,z+Math.floor(i/12)*0.54-0.5,
        0.19,0.19,0.2,0,[0xe5ad35,0xad3e21,0x749748][i%3]);
    }
  }
  sign(root,block,21,-49,['WILLOWMERE  ↑','DINING HALL  →'],-half,6);
  sign(root,block,12,-45.48,['DINING HALL  →','WILLOWMERE  →']);
  sign(root,block,stair.x,stair.start,['ORPHANAGE  ↑'],Math.PI,stair.width);
  sign(root,block,-5.6,-45.48,['←  DORMITORIES','←  SACRISTY']);
  sign(root,block,109,-54,['←  WINDMILL','↑  SHEEPFOLD','ORCHARD  →'], -half);
  sign(root,block,118,-54,['WINDMILL  ↑','SHEEPFOLD  →']);
  sign(root,block,117,-44,['ORCHARD  ↑','↖  SMITHY'],Math.PI);
  sign(root,block,33,15,['WILLOWMERE  ↑','←  ORPHANAGE']);
  // Bundled sacks of grain beside the miller's delivery handcart.
  for (const s of [-1,1]) {
    k.emit(k.ring,iron,104+s*1.16,0.72,-107,0.79,0.79,0.79,Math.PI/2);
    for (let i=0;i<6;i++) {
      k.cube(cedar,104+s*1.16,0.72,-107,0.09,1.54,0.07,[i*Math.PI/6,0,0]);
    }
    k.cube(cedar,104+s,1.28,-107,0.14,0.57,3.1);
    k.cube(cedar,104+s*0.67,0.91,-105.25,0.15,0.14,3.8);
  }
  k.cube(cedar,104,0.86,-107,2.12,0.23,3.1);
  for (let i=0;i<5;i++) {
    const x=103.53+i%2*0.94,z=-108+Math.floor(i/2);
    k.emit(k.ball,lime,x,1.46,z,0.45,0.66,0.48,0,0xb59e7b);
    k.pole(cedar,x,2.06,z,0.16,0.09);
    k.emit(k.tip,lime,x,2.18,z,0.18,0.19,0.18,[Math.PI,0,0],0xb59e7b);
  }
  block(104,-107,2.45,3.15,2.1);
  const [mx,mz]=mill;
  const towerZ=mz-7;
  k.emit(new THREE.CylinderGeometry(3.1,5,13,24),lime,mx,6.4,towerZ,1,1,1);
  block(mx,towerZ,9.8,9.8,15);
  k.emit(k.tip,thatch,mx,14.8,towerZ,4.21,4.6,4.21);
  k.cube(cedar,mx,1.56,towerZ+4.85,2.1,3.24,0.32);
  for (const y of [3.5,8,12.65]) k.pole(cedar,mx,y,towerZ,5.34-y*0.143,0.22);
  for (const side of [-1,1]) {
    k.cube(cedar,mx+side*1.19,1.62,towerZ+4.94,0.21,3.48,0.38);
    for (const y of [0.61,2.61]) k.cube(iron,mx+side*0.64,y,towerZ+5.08,0.84,0.14,0.11);
    k.cube(brass,mx+side*0.19,1.37,towerZ+5.14,0.13,0.42,0.08);
  }
  k.cube(cedar,mx,3.32,towerZ+4.97,2.84,0.23,0.41);
  k.cube(lime,mx-0.34,1.98,towerZ+5.04,0.58,0.76,0.05);
  for (let i=0;i<4;i++) k.cube(ink,mx-0.34,1.79+i*0.11,towerZ+5.08,0.39,0.028,0.015);
  const rotor=new THREE.Group();
  rotor.position.set(mx,9.55,towerZ+5.68);
  root.add(rotor);
  const sails=kit(rotor);
  for (let j=0;j<4;j++) {
    const a=j*half;
    sails.cube(cedar,3.88*Math.cos(a),3.88*Math.sin(a),0,7.92,0.22,0.21,[0,0,a]);
    sails.cube(lime,5*Math.cos(a)-0.83*Math.sin(a),5*Math.sin(a)+0.83*Math.cos(a),0,5.61,1.45,0.1,[0,0,a]);
    for (let i=0;i<6;i++) {
      sails.cube(cedar,(2.4+i)*Math.cos(a)-0.83*Math.sin(a),(2.4+i)*Math.sin(a)+0.83*Math.cos(a),0.09,0.09,1.86,0.12,[0,0,a]);
    }
  }
  sails.emit(sails.ball,iron,0,0,0,0.61,0.61,0.54);
  sails.finish();
  inspect(mx,towerZ+5,'MILL DOOR',['Flour dust coats a delivery slate. The orphanage gets twelve loaves this morning. Tomorrow it gets ten.']);

  const [px,pz]=pasture;
  for (const side of [-1,1]) {
    for (const dir of [-1,1]) {
      const x=px+side*10,z=pz+dir*10;
      for (let i=0;i<3;i++) {
        k.pole(cedar,x,0.72,pz+dir*(4+3*i),0.14,1.62);
        k.pole(cedar,px+side*(4+3*i),0.72,z,0.14,1.62);
      }
      for (const y of [0.5,1.18]) {
        k.cube(cedar,x,y,pz+dir*7,0.15,0.13,6);
        k.cube(cedar,px+side*7,y,z,6,0.13,0.15);
      }
      block(x,pz+dir*7,0.24,6,1.3);
      block(px+side*7,z,6,0.24,1.3);
    }
  }
  const [ox,oz]=orchard;
  for (let j=0;j<4;j++) {
    const x=ox-4+1.5*j;
    k.cube(cedar,x,0.34,oz+5,1.29,0.81,1.19);
    for (let i=0;i<16;i++) k.emit(k.ball,fruit,x-0.44+(i%4)*0.29,0.77,oz+4.55+Math.floor(i/4)*0.29,0.15,0.15,0.15,0,0xba4224);
  }
  block(ox-1.75,oz+5,5.83,1.21,1);
  inspect(ox,oz+5,'APPLE CRATES',['“For the Sisters.” There are little peck marks in the softest fruit.']);
  const [fx,fz]=forge;
  const forgeUpdate=buildForge(root,fx,fz-3,3,block);
  inspect(fx+2,fz-2.13,'ANVIL',['Three unfinished brass clasps bear the same markings as the seals at the church.']);
  k.finish();
  return (time,dt)=>{rotor.rotation.z=time*0.28;forgeUpdate(time,dt);};
}
