import * as THREE from 'three';
import { kit, point, brass, stone, ink, lamp, cedar, slate, stoneMaps } from './architecture.js';
import { room, linen, quilts, oak } from './interiors.js';
import { arch } from './cathedral.js';

export const upperY=8;
const plaster=new THREE.MeshStandardMaterial({ ...stoneMaps,color:0xe5d1b3 });
const red=new THREE.MeshStandardMaterial({ ...stoneMaps,color:0x8d1930 });
const gilt=new THREE.MeshStandardMaterial({color:0xf8d98d,emissive:0xffaf46,emissiveIntensity:1.32});
const panes=[0x345291,0x9a3c51,0xe8ac67,0x64aebb].map(color=>
  new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.05,roughness:0.24}));
const blossoms=new THREE.IcosahedronGeometry(1,1);
const blossomMaterial=new THREE.MeshStandardMaterial({color:0xffd4ed,emissive:0x3a1021,roughness:0.96});
const triangle=new THREE.Shape();
triangle.moveTo(-1,0);
triangle.lineTo(1,0);
triangle.lineTo(0,1);
triangle.closePath();
const pediment=new THREE.ExtrudeGeometry(triangle,{depth:0.32,bevelEnabled:false});

export const stair={x:-12,start:-46,end:-34,width:4,count:32};
const run=stair.end-stair.start;
const tread=run/stair.count;
const rise=upperY/stair.count;
// The rear stair rises south to a landing in the upper common room.
export function onStairs(x,z) {
  return Math.abs(x-stair.x)<stair.width/2 && z>=stair.start && z<=stair.end;
}
export function churchFloor(x,z,y) {
  if (onStairs(x,z)) return Math.min(upperY,Math.floor((z-stair.start)/tread+1)*rise);
  if (y>upperY-0.55) return upperY;
  if (z>=-14 && z<=-7 && Math.abs(x)<5.8) return -(z+14)*1.6/7;
  return 0;
}

function facade(k,block) {
  function cross(x,y,z,size) {
    k.cube(gilt,x,y,z,0.18*size,2.46*size,0.17*size);
    k.cube(gilt,x,y+size*0.34,z,1.48*size,0.18*size,0.2*size);
  }
  function gable(x,y,z,w,h,d) {
    k.emit(pediment,plaster,x,y,z,w,h,1);
    const angle=Math.atan2(h,w);
    for (const s of [-1,1]) {
      const tilt=[0,0,-angle*s];
      k.cube(slate,x+s*w/2,y+h/2+0.19,z-d/2+0.64,Math.hypot(w,h)+0.75,0.44,d,tilt);
      k.cube(cedar,x+s*w/2,y+h/2,z+0.65,Math.hypot(w,h)+0.9,0.32,0.28,tilt);
      k.cube(brass,x+s*w/2,y+h/2+0.14,z+0.81,Math.hypot(w,h)+0.9,0.064,0.08,tilt);
      k.beam(ink,point(x+s*w,y,z+0.62),point(x+s*(w+0.74),y+0.62,z+0.62),0.15);
    }
  }
  function lancet(x,y,z,h) {
    k.cube(ink,x,y,z,2.1,h,0.21);
    for (let i=-1;i<=1;i++) {
      for (let j=0;j<6;j++) {
        const py=y+(j-2.5)*(h-0.32)/6;
        k.cube(panes[(j+2*Math.abs(i))%4],x+0.56*i,py,z+0.13,0.48,(h-0.32)/6-0.064,0.1);
        k.cube(brass,x+0.56*i,py,z+0.21,0.28,0.28,0.05,[0,0,Math.PI/4]);
      }
    }
    for (const s of [-1,1]) {
      k.cube(stone,x+s*1.17,y,z,0.23,h+0.35,0.41);
      k.cube(ink,x+0.58*s,y+h/2+0.56,z,1.99,0.26,0.32,[0,0,-s*0.85]);
    }
    k.cube(stone,x,y-h/2,z,2.85,0.33,0.61);
  }
  // A single lantern tower crowns the ridge.
  k.cube(plaster,0,22.5,-27,10,17,12);
  for (const s of [-1,1]) {
    k.cube(cedar,s*4.87,24,-20.86,0.49,14,0.42);
    lancet(s*1.52,27.34,-20.8,5.72);
    for (const y of [24.55,30.5]) k.cube(brass,s*4.87,y,-20.86,0.82,0.29,0.71);
  }
  gable(0,30.7,-20.7,5.46,4.6,13.5);
  k.emit(k.tip,slate,0,36,-27,7.8,13,7.8);
  for (let i=0;i<4;i++) k.pole(brass,0,41+i*0.48,-27,0.91-i*0.18,0.29);
  cross(0,44,-27,1.78);
  gable(0,17,-18.36,10.5,7.44,7.7);
  gable(0,12.68,-14.39,5.74,4.9,5.36);
  cross(0,14.88,-13.79,0.91);
  for (const s of [-1,1]) k.pole(cedar,s*4.9,10,-14,0.24,5.58);
  k.cube(cedar,0,7.26,-16.52,10.34,0.36,4.62);
  for (const s of [-1,1]) {
    k.cube(plaster,s*4.81,3.71,-16.6,1.02,7.42,4.82);
    block(s*4.81,-16.6,1.02,4.82,7.5);
    k.cube(cedar,s*3.92,2.96,-16.86,0.24,5.92,3.51);
    block(s*3.92,-16.86,0.26,3.51,6);
    k.cube(cedar,s*4.07,3.45,-14.08,0.41,6.9,0.4);
    k.lantern(s*4.86,4.3,-13.54,1.18);
    for (const x of [11.5,19,30.8]) {
      k.cube(stone,s*x,7.5,-18.65,0.8,15,1.25);
      k.cube(ink,s*x,1.14,-18.56,1.38,2.32,1.7);
      block(s*x,-18.56,1.38,1.7,15);
    }
    for (const x of [9.45,14.15,24.53,28]) {
      lancet(s*x,4.4,-18.36,4.28);
      lancet(s*x,11.57,-18.36,4.72);
    }
    for (const x of [6.7,21.57]) {
      const px=x*s;
      k.cube(red,px,5.9,-17.72,2.26,8.9,0.12);
      k.cube(brass,px,10.45,-17.72,2.94,0.12,0.15);
      for (const side of [-1,1]) {
        k.cube(brass,px+side*1.08,5.9,-17.62,0.064,8.83,0.05);
        k.cube(brass,px+side*0.51,1.97,-17.58,1.41,0.07,0.08,[0,0,side*0.72]);
      }
      k.emit(k.ring,linen,px,6.1,-17.59,0.75,0.75,0.75);
      cross(px,5.97,-17.55,0.89);
    }
    for (const y of [7.86,15.32]) {
      k.cube(ink,s*20.72,y,-18.6,22.7,0.35,1.28);
      k.cube(brass,s*20.72,y-0.2,-18.05,22.7,0.07,0.26);
    }
    k.cube(slate,s*24,15.9,-32,18.1,0.42,29,[0,0,-s*0.18]);
    k.cube(slate,s*24,8.56,-17.31,17.3,0.33,3.04,[0.37,0,0]);
    k.cube(slate,s*24,8.04,-55,18.1,0.45,23,[0,0,-s*0.16]);
    k.cube(stone,s*18,0.32,-9,24,1.07,0.72);
    k.cube(stone,s*18,1.83,-9,24,0.22,0.75);
    block(s*18,-9,24,0.8,1.9);
    for (let i=0;i<=24;i++) k.pole(stone,s*(6+i),1.23,-9,i%6?0.13:0.36,1.52);
    for (const x of [6,18,30]) {
      k.pole(ink,x*s,2.08,-9,0.48,0.22);
      k.lantern(x*s,2.72,-9);
    }
  }
  for (let j=0;j<14;j++) {
    const y=-1.6*(j+0.5)/14;
    k.cube(stone,0,y-0.18,-13.75+j*0.5,11.93,0.36,0.51);
  }
  k.cube(stone,0,-0.27,-16.27,12,0.52,4.55);
  for (const side of [-1,1]) {
    for (const x of [19,31]) {
      const px=side*x, z=x===19?0:-4;
      k.pole(cedar,px,3.8,z,0.51,10.8);
      block(px,z,1.1,1.1,10);
      for (let i=0;i<14;i++) {
        const end=point(px+Math.sin(i*2.4)*4.1,7+i%4,z+Math.cos(i*2.4)*3.8);
        k.beam(cedar,point(px,4,z),end,0.19);
        k.emit(blossoms,blossomMaterial,end.x,end.y,end.z,2.9,1.61,2.8,i,i%3?0xffafc1:0xf98caa);
        for(let n=0;n<24;n++) k.emit(k.boulder,blossomMaterial,end.x+2.9*Math.sin(n*5),end.y+1.68*Math.cos(n*4),
          end.z+2.8*Math.sin(i+n),0.77,0.61,0.81,n,n%2?0xffcee7:0xe991b1);
      }
    }
  }
}

export function buildAbbey(root,k,block,upperBlock,inspect) {
  facade(k,block);
  const ground=room(k,block,0,0);
  function wall(r,x,z,w,d,h=7.8) {
    r.box(plaster,x,h/2,z,w,h,d);
    r.solid(x,z,w,d,h);
  }
  for (const side of [-1,1]) {
    k.cube(cedar,side*24.87,-0.15,-42,14.7,0.24,46);
    for (let j=0;j<46;j++) k.cube(oak,side*24.87,-0.04,-19.5-j,14.7,0.08,0.985);
    wall(ground,side*32,-32,0.58,26);
    wall(ground,side*32,-59,0.58,12);
    k.cube(cedar,side*32,6.36,-49,0.58,2.7,8);
    wall(ground,side*25,-19,14,0.78);
    wall(ground,side*25,-65,14,0.6);
    k.cube(cedar,side*25,7.64,-54.4,14,0.33,21.2);
    for (const x of [19.5,28.5]) wall(ground,side*x,-54,x===19.5?3:7,0.42);
    for (const z of [-24,-34,-43,-57,-62]) {
      k.cube(cedar,side*25,6.99,z,14,0.48,0.48);
      for (const x of [18.72,31.48]) {
        const s=x>25?-1:1;
        k.cube(cedar,side*x,3.47,z+1.69,0.44,6.94,0.44);
        k.beam(oak,point(side*x,5.16,z+1.69),point(side*(x+s*2.54),7,z+1.69),0.17);
        k.cube(brass,side*x,5.11,z+1.69,0.51,0.11,0.51);
      }
      k.cube(cedar,side*25,7,z+1.69,14,0.37,0.42);
      k.pole(ink,side*25,6.13,z,0.035,1.4);
      ground.lantern(side*25,5.14,z);
      k.cube(lamp,side*31.65,3.8,z,0.12,3.44,2.43);
      for (let i=-1;i<=1;i++) k.cube(cedar,side*31.55,3.8,z+i,0.14,3.67,0.12);
      for (const y of [2.04,3.58,5.52]) k.cube(cedar,side*31.53,y,z,0.24,0.14,2.72);
      arch(k,side*31.51,z,1.29,5.1,1.1,Math.PI/2);
    }
    for (const [z,len] of [[-32,26],[-59,12]]) {
      k.cube(cedar,side*31.65,0.74,z,0.16,1.52,len);
      k.cube(oak,side*31.54,1.51,z,0.26,0.12,len);
      for(let i=1;i<len;i+=2) k.cube(oak,side*31.56,0.71,z-len/2+i,0.12,1.46,0.14);
    }
  }
  // Both wings open into the nave and out to the valley at the crossing.
  for (const z of [-26,-34,-42]) {
    ground.table(26,z,5.5,2.38);
    for (const side of [-1,1]) {
      k.cube(cedar,26,0.65,z+side*2.09,5,0.19,0.66);
      for (const x of [23.88,26,28.12]) k.cube(cedar,x,0.31,z+side*2.09,0.18,0.62,0.59);
      for (const x of [24.55,26,27.45]) {
        ground.pot(linen,x,1.16,z+side*0.78,0.31,0.08);
        ground.pot(quilts[3],x+0.39,1.26,z+side*0.64,0.104,0.28);
        ground.ball(quilts[0],x,1.32,z+side*0.78,0.13,0.13,0.13);
      }
      block(26,z+side*2.09,5,0.66,0.84);
    }
    ground.shelves(-29,z,true);
  }
  ground.table(-24,-29,4,2,false);
  ground.table(-24,-39,4,2,false);
  for (const x of [21,25,29]) {
    ground.hearth(x,-63.95);
    ground.shelves(-x,-63.98,false);
    ground.shelves(-x,-56,false);
  }
  ground.table(27,-59,5,2);
  ground.box(linen,26,1.13,-58.6,0.97,0.03,0.58);
  inspect(27,-59,'KITCHEN ORDER',['A flour-stained slip calls for two fewer breakfasts. It was signed before the selection.']);
  inspect(-24,-29,'SACRISTY DESK',['Wax shavings cover a brass plate engraved with the three village seals.']);
  // The floor is cut away over the stairwell. The two storeys have separate collision lists.
  const upstairs=new THREE.Group();
  upstairs.position.y=upperY;
  root.add(upstairs);
  const top=kit(upstairs), r=room(top,upperBlock,0,0);
  for (const [x,z,w,d] of [[0,-26.5,64,15],[-23,-39,18,10],[11,-39,42,10]]) {
    r.box(oak,x,-0.18,z,w,0.36,d);
  }
  for(let i=0;i<stair.count;i++){
    const z=stair.start+i*tread, y=(i+1)*rise;
    k.cube(cedar,stair.x,y-rise/2,z+tread/2,stair.width,rise,tread);
    k.cube(brass,stair.x,y-0.025,z,stair.width,0.05,0.04);
  }
  for(const side of [-1,1]){
    const x=stair.x+side*stair.width/2;
    block(x,stair.start+run/2,0.19,run,1.4);
    upperBlock(x,-39,0.19,10,1.4);
    const foot=point(x,0,stair.start),summit=point(x,upperY,stair.end);
    k.beam(cedar,foot,summit,0.17);
    k.beam(oak,foot.clone().setY(1.2),summit.clone().setY(upperY+1.2),0.09);
    for(let i=0;i<=stair.count;i+=2){
      k.pole(cedar,x,i*rise+0.6,stair.start+i*tread,0.064,1.2);
    }
    // Guard the landing along the exposed sides of the cutout.
    k.cube(oak,x+side*0.12,upperY+0.57,-39,0.17,1.14,10);
    k.cube(brass,x+side*0.12,upperY+1.15,-39,0.21,0.06,10);
  }
  block(stair.x,stair.end+0.24,stair.width,0.21,7.9);
  for (const s of [-1,1]) {
    wall(r,s*32,-31.5,0.57,25,7.5);
    wall(r,s*17,-31.5,0.39,7.3,7.5);
    for (const z of [-21.5,-41.5]) wall(r,s*17,z,0.39,5,7.5);
    wall(r,s*24.5,-31.5,15,0.42,7.5);
    wall(r,s*17.5,-19,29,0.67,7.5);
    r.box(cedar,s*17.5,0.74,-19.56,28.6,1.5,0.15);
    r.box(oak,s*17.5,1.5,-19.67,28.6,0.15,0.18);
    for (const x of [6.7,11.6,22.4,27.3]) {
      r.box(cedar,s*x,3.67,-19.61,2.57,3.97,0.22);
      r.box(panes[3],s*x,3.67,-19.77,2.31,3.64,0.15);
      arch(top,s*x,-19.84,1.19,5.24,1.03);
      for (const i of [-1,0,1]) {
        r.box(cedar,s*x+i*0.69,3.67,-19.89,0.086,3.76,0.118);
        r.box(cedar,s*x,3.67+i*1.22,-19.89,2.39,0.088,0.118);
      }
      r.box(oak,s*x,1.71,-19.81,2.83,0.17,0.52);
    }
    for (const z of [-25,-37]) {
      r.box(cedar,0,7.04,z,63.9,0.42,0.41);
      for (const x of [17,31.55]) r.box(cedar,s*x,3.5,z-2.23,0.34,7,0.34);
      r.box(cedar,s*17,5.52,z,0.56,3.5,4.24);
      r.box(oak,s*17,3.79,z,0.64,0.19,4.29);
      r.box(cedar,s*31.55,3.54,z,0.2,3.52,0.13);
      r.box(cedar,s*31.55,3.54,z,0.22,0.12,2.64);
    }
    r.box(cedar,s*24.5,7.29,-31.5,15,0.28,25);
    for (const z of [-25,-37]) {
      r.box(quilts[0],s*23,0.024,z,6,0.044,3.35);
      r.box(lamp,s*31.62,3.5,z,0.08,3.2,2.5);
      r.lantern(s*24,4.52,z);
      r.pot(cedar,s*24,6.08,z,0.04,2.74);
    }
  }
  for (const [x,w] of [[-23,18],[11,42]]) wall(r,x,-44,w,0.47,7.5);
  r.box(cedar,0,7.4,-31.5,34,0.28,25);
  for (const x of [-7,7]) {
    r.pot(cedar,x,5.81,-31,0.04,3);
    r.lantern(x,4.09,-31);
  }
  // Twin dormitories occupy the west wing.
  for (const z of [-22.22,-28.78,-34.22,-40.78]) {
    for (const x of [-29,-25,-21]) r.bed(x,z,quilts[z<-32?2:0]);
  }
  r.bed(29,-28,quilts[1]);
  r.table(23,-25,3.7,1.8,false);
  for (const x of [20,24,28]) r.shelves(x,-43.32,true);
  r.table(25,-37,4,2,false);
  r.box(quilts[2],0,0.028,-32,13,0.05,8);
  r.table(0,-32,4.3,2.3,false);
  for (const x of [-4,4]) {
    r.box(cedar,x,0.4,-32,1.24,0.72,4);
    r.box(quilts[0],x,0.81,-32,1.26,0.17,4);
    upperBlock(x,-32,1.25,4,1);
  }
  // The balcony sits over the front porch.
  r.box(oak,0,-0.18,-16.4,10,0.35,5.6);
  for (const x of [-5,5]) {
    r.box(cedar,x,0.78,-16.4,0.22,1.56,5.6);
    upperBlock(x,-16.4,0.28,5.6,1.6);
  }
  r.box(cedar,0,1.38,-13.65,10.1,0.21,0.3);
  upperBlock(0,-13.65,10.1,0.3,1.6);
  for (let i=-8;i<=8;i++) r.pot(cedar,i*0.6,0.7,-13.65,0.073,1.4);
  inspect(25,-37,'STUDY ATLAS',['Three roads leave the church. Someone has drawn a fourth line beneath the mountain.'],upperY);
  inspect(-21,-22,'MAX’S BUNK',['Two initials are cut into the headboard beside a drawing of a dragon.'],upperY);
  top.finish();
}
