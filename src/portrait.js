import * as THREE from 'three';
import {createHero} from './hero.js';

// Separate pose, same rig and inventory. Opening the journal never advances combat.
export function createPortrait(progress){
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.toneMapping=THREE.AgXToneMapping;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','Cael in his current equipment. Drag to rotate.');
  canvas.setAttribute('role','img');
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,0.1,12);
  const actor=new THREE.Group();
  const model=createHero(actor,progress);
  scene.add(actor,new THREE.HemisphereLight(0xfff5df,0x857267,1.65));
  const key=new THREE.DirectionalLight(0xffe1bf,2.55);
  key.position.set(-3,4,5);
  const rim=new THREE.DirectionalLight(0xb5deff,4);
  rim.position.set(2,3,-3);
  scene.add(key,rim);
  actor.rotation.y=-0.18;
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove=e=>{
    if(canvas.hasPointerCapture(e.pointerId))actor.rotation.y+=e.movementX*0.016;
  };
  let frame,previous;
  function draw(now){
    const dt=Math.min(0.05,(now-previous)/1000);
    previous=now;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w && h){
      const ratio=Math.min(devicePixelRatio*1.5,2);
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
        renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
        const height=h<200?1.13:1.74;
        camera.top=height/2;
        camera.bottom=-camera.top;
        camera.right=camera.top*w/h;
        camera.left=-camera.right;
        camera.position.set(0,2.43-camera.top,5);
        camera.updateProjectionMatrix();
      }
      model.update(dt,0,false,false);
      renderer.render(scene,camera);
    }
    frame=requestAnimationFrame(draw);
  }
  return {
    mount(container){
      container.prepend(canvas);
      previous=performance.now();
      frame=requestAnimationFrame(draw);
    },
    stop(){cancelAnimationFrame(frame);}
  };
}
