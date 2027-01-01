import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {ink,lamp,brass,cedar,stone,point,kit} from './architecture.js';

const mirrors=[];
export function reflect(root,w,d,y,z,sea=false){
  const mirror=new Reflector(new THREE.PlaneGeometry(w,d),{
    textureWidth:512,textureHeight:512,multisample:0,clipBias:0.002,color:sea?0x9cbac5:0xbab9b6
  });
  mirror.rotation.x=-Math.PI/2;
  mirror.position.set(0,y,z);
  mirror.material.transparent=true;
  mirror.material.depthWrite=false;
  mirror.material.uniforms.amount={value:0};
  mirror.material.fragmentShader='uniform float amount;\n'+mirror.material.fragmentShader.replace(
    'blendOverlay( base.rgb, color ), 1.0','blendOverlay( base.rgb, color ), amount');
  const draw=mirror.onBeforeRender;
  mirror.onBeforeRender=function(renderer,scene,camera){
    if(renderer.getRenderTarget()===this.userData.frame)draw.call(this,renderer,scene,camera);
  };
  root.add(mirror);
  mirrors.push({mirror,sea});
}

export function wetSurfaces(frame,raining,hdr){
  for(const {mirror,sea} of mirrors){
    mirror.userData.frame=frame;
    mirror.visible=hdr && (sea || raining);
    mirror.material.uniforms.amount.value=sea?0.51:0.32;
  }
}

export function marketLane(root,k,block){
  for(let i=0;i<34;i++){
    for(let j=0;j<8;j++){
      k.cube(stone,(j-3.5)*0.9,-0.053,7.75+i*0.5,0.886,0.1,0.488);
    }
  }
  reflect(root,7.2,17,0.001,16);
  for(let row=0;row<11;row++){
    const z=8+row*1.6;
    const a=8+row%3;
    const cable=x=>point(x,6.7+a*(Math.cosh(x/a)-Math.cosh(4.5/a)),z);
    for(const s of [-1,1]){
      if(row%5===0){
        k.pole(cedar,s*4.5,3.38,z,0.105,6.76);
        block(s*4.5,z,0.25,0.25,6.8);
        k.lantern(s*4.5,3.8,z,0.85);
      }
      if(row<10)k.beam(ink,cable(s*4.5),point(s*4.5,6.7,z+1.6),0.032);
    }
    for(let j=0;j<20;j++){
      const x=-4.5+j*0.45;
      k.beam(ink,cable(x),cable(x+0.45),0.016);
      const p=cable(x+0.225);
      k.pole(brass,p.x,p.y-0.065,z,0.038,0.13);
      k.emit(k.ball,lamp,p.x,p.y-0.19,z,0.084,0.115,0.084);
    }
  }
}

export function cafe(home,block){
  const k=kit(home);
  for(const s of [-1,1]){
    const x=s*3;
    k.pole(cedar,x,0.56,1.85,0.13,1.12);
    k.pole(cedar,x,1.12,1.85,0.91,0.12);
    k.pole(brass,x,1.3,1.85,0.11,0.24);
    for(const v of [-1,1])k.cube(ink,x,0.36,1.85+v*1.18,1.36,0.72,0.47);
    k.lantern(x,3.22,1.85,0.82);
    k.pole(ink,x,4.4,1.85,0.025,2);
    block(x,1.85,2,2.9,1.3);
  }
  k.finish();
}
