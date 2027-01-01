import * as THREE from 'three';
import {kit,cedar,brass,ink,lamp,stone} from './architecture.js';

const entries=[];
let nearby;
const hint=document.createElement('div');
hint.style.cssText='position:absolute;bottom:23%;left:50%;transform:translateX(-50%);background:#161618df;color:#f6d991;padding:8px 18px;border:1px solid #ac8753;pointer-events:none;z-index:12';
hint.hidden=true;
document.getElementById('game').append(hint);

export function doorway(root,x,z,width,height,angle=0,depth=7,span=8){
  const frame=new THREE.Group();
  frame.position.set(x,0,z);
  frame.rotation.y=angle;
  root.add(frame);
  const leaves=[-1,1].map(side=>{
    const panel=new THREE.Group();
    frame.add(panel);
    const k=kit(panel);
    k.cube(cedar,0,height/2,0,width/2,height,0.12);
    for(const y of [0.23,height-0.23])k.cube(ink,0,y,0,width/2,0.12,0.16);
    for(const face of [-1,1]){
      k.cube(brass,-side*width*0.17,1.32,face*0.1,0.07,0.36,0.09);
      for(let j=-2;j<=2;j++)k.cube(ink,j*width/10,height/2,face*0.065,0.018,height,0.014);
    }
    k.finish();
    return panel;
  });
  entries.push({frame,leaves,width,depth,span,progress:0,open:false});
  leaves.forEach((leaf,i)=>leaf.position.x=(i?1:-1)*width/4);
}

export function toggleDoor(){
  if(nearby)nearby.open=!nearby.open;
}

const local=new THREE.Vector3();
let room;
const before=new THREE.Vector3();
export function updateDoors(player,dt,active,startX=player.x,startZ=player.z){
  nearby=room=null;
  for(const entry of entries){
    const {frame,width,depth,span,leaves}=entry;
    frame.worldToLocal(local.copy(player));
    if(Math.abs(local.z)>depth+4 || Math.abs(local.x)>span || Math.abs(local.y)>3)continue;
    frame.worldToLocal(before.set(startX,player.y,startZ));
    const crossed=local.z*before.z<0 && Math.abs(before.z-local.z)<1.5;
    const occupied=Math.abs(local.z)<0.62 && Math.abs(local.x)<width/2;
    if(occupied && entry.progress>0.6)entry.open=true;
    entry.progress=THREE.MathUtils.clamp(entry.progress+(entry.open?1:-1)*dt*2.4,0,1);
    const slide=THREE.MathUtils.smoothstep(entry.progress,0,1);
    leaves.forEach((leaf,i)=>leaf.position.x=(i?1:-1)*width*(0.25+slide/2));
    if(Math.abs(local.x)<width/2+0.38 && (crossed || Math.abs(local.z)<0.57) && Math.abs(local.x)+0.5>slide*width/2){
      local.z=Math.sign(before.z||local.z||1)*0.57;
      player.copy(frame.localToWorld(local.clone()));
    }
    if(local.z<0 && local.z>-depth && Math.abs(local.x)<span/2)room=entry;
    if(active && Math.abs(local.x)<width/2+0.7 && Math.abs(local.z)<2.6)nearby=entry;
  }
  hint.hidden=!nearby;
  if(nearby)hint.textContent=nearby.open?'O   ·   Close door':'O   ·   Open door';
  return !!room;
}

export function indoorCamera(position){
  if(!room || room.frame.getWorldPosition(local).distanceTo(position)>24)return;
  const {frame,depth,span}=room;
  frame.worldToLocal(position);
  position.x=THREE.MathUtils.clamp(position.x,0.48-span/2,span/2-0.48);
  position.z=THREE.MathUtils.clamp(position.z,0.48-depth,-0.36);
  position.y=THREE.MathUtils.clamp(position.y,0.7,3.35);
  frame.localToWorld(position);
}

// Local walls leave the entrance clear. The caller owns the district colliders.
export function shell(root,w,d,h,gap,material,block,windows=false){
  const k=kit(root);
  function wall(x,z,width,depth){
    k.cube(material,x,h/2,z,width,h,depth);
    block(x,z,width,depth);
  }
  wall(0,-d/2,w,0.26);
  for(const side of [-1,1]){
    wall(side*w/2,0,0.26,d);
    const center=side*(w+gap)/4;
    const width=(w-gap)/2;
    if(windows){
      block(center,d/2,width,0.26);
      k.cube(material,center,0.95,d/2,width,1.9,0.26);
      k.cube(material,center,(h+3.94)/2,d/2,width,h-3.94,0.26);
      for(const [start,end] of [[gap/2,2.29],[3.71,w/2]]){
        k.cube(material,side*(start+end)/2,2.92,d/2,end-start,2.04,0.26);
      }
    }else wall(center,d/2,width,0.26);
  }
  k.cube(cedar,0,(h+3)/2,d/2,gap,h-3,0.3);
  k.cube(stone,0,-0.095,0,w,0.2,d);
  k.cube(cedar,0,h,0,w,0.14,d);
  k.cube(ink,0,0.023,0,w*0.42,0.028,d*0.72);
  k.cube(cedar,0,0.47,-d/2+0.62,3.2,0.94,0.82);
  k.cube(brass,0,0.88,-d/2+1.05,3.2,0.06,0.05);
  k.pole(lamp,0,1.21,-d/2+0.64,0.14,0.52);
  block(0,-d/2+0.62,3.2,0.82);
  k.finish();
  doorway(root,0,d/2+0.23,gap,3,0,d,w);
}
