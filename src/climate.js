import {lanterns} from './architecture.js';
import * as THREE from 'three';

const phases=['Clear','Cloudy','Rain','Mist','Clear','Mist','Cloudy','Rain','Cloudy'];
const palettes={
  Clear:[0,0,0], Cloudy:[0.78,0,0.17], Rain:[1,1,0.43], Mist:[0.55,0,1]
};
const night=new THREE.Color(0x192641), daylight=new THREE.Color(0x9bbcca);
const twilight=new THREE.Color(0xf1a375), wet=new THREE.Color(0x819093);
const moon=new THREE.Color(0x90b9ff), noon=new THREE.Color(0xffebcd);
const warm=new THREE.Color(0xff9e53);

export function createClimate(scene, sun, ambient, sky, direction, shafts) {
  const status=document.createElement('div');
  status.id='weatherClock';
  document.getElementById('game').appendChild(status);
  const drops=new Float32Array(1250*6);
  for (let j=0;j<drops.length;j+=6) {
    drops[j]=Math.random()*48-24;
    drops[j+1]=Math.random()*20;
    drops[j+2]=Math.random()*48-24;
    drops[j+3]=drops[j]+0.074;
    drops[j+4]=drops[j+1]-0.64;
    drops[j+5]=drops[j+2];
  }
  const geometry=new THREE.BufferGeometry();
  const positions=new THREE.BufferAttribute(drops,3);
  geometry.setAttribute('position',positions);
  const rain=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({
    color:0xcce7ff,transparent:true,depthWrite:false,opacity:0.42
  }));
  const lights=Array.from({length:12},()=>new THREE.Vector3());
  const world=new THREE.Vector3();
  let sampleAt=0;
  const lastFocus=new THREE.Vector3(Infinity,0,0);
  rain.material.onBeforeCompile=shader=>{
    shader.uniforms.lamps={value:lights};
    shader.vertexShader='uniform vec3 lamps[12]; varying float scatter;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 p=(modelMatrix*vec4(position,1.)).xyz;
      scatter=0.;
      for(int i=0;i<12;i++){
        vec3 l=lamps[i]-p;
        float falloff=1.-smoothstep(.5,6.,length(l));
        float phase=pow(max(0.,dot(normalize(l),normalize(p-cameraPosition))),5.);
        scatter=max(scatter,falloff*(.23+2.8*phase));
      }
    `);
    shader.fragmentShader='varying float scatter;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=scatter;
      outgoingLight*=vec3(1.9,1.4,.92);
      #include <opaque_fragment>
    `);
  };
  rain.frustumCulled=false;
  scene.add(rain);
  let hours=8, seconds=0, lastLabel='';
  const state={hour:8,storm:false,wait(){hours+=3;}};
  const uniforms=sky.material.uniforms;
  function update(dt,focus,sheltered,summit,started) {
    seconds+=dt;
    hours+=dt/36;
    state.hour=hours%24;
    const sector=Math.floor(hours/2), mix=THREE.MathUtils.smoothstep(hours%2,0,0.35);
    const current=phases[(sector+5)%phases.length], before=phases[(sector+4)%phases.length];
    const [cloud,shower,mist]=palettes[current].map((v,i)=>THREE.MathUtils.lerp(palettes[before][i],v,mix));
    state.storm=shower>0.5 && !summit;
    const angle=(state.hour-6)*Math.PI/12;
    const elevation=Math.sin(angle);
    const day=summit?0.86:THREE.MathUtils.smoothstep(elevation,-0.17,0.27);
    const glow=summit?0.86:1-THREE.MathUtils.smoothstep(Math.abs(elevation),0.02,0.42);
    const cover=summit?0:cloud;
    direction.set(summit?-0.8:-Math.cos(angle),summit?0.57:0.21+Math.abs(elevation),summit?-0.6:0.6).normalize();
    sun.color.copy(moon).lerp(noon,day).lerp(warm,glow*0.85);
    sun.intensity=(0.46+day*2.78)*(1-cover*0.78);
    ambient.color.set(0x829dda).lerp(new THREE.Color(0xcde4ff),day);
    ambient.intensity=0.72+day*0.93+(sheltered?0.48:0);
    scene.fog.color.copy(night).lerp(daylight,day).lerp(twilight,glow*0.72).lerp(wet,cover*0.74).multiplyScalar(0.34+0.66*day);
    scene.fog.far=summit?275:275-mist*191;
    scene.fog.near=summit?32:32-22*mist;
    uniforms.day.value=day;
    uniforms.cloud.value=cover;
    uniforms.elapsed.value=seconds;
    shafts.directLight.value=(0.06+0.94*day)*(1-cover*0.84);
    rain.visible=shower>0.01 && !sheltered && !summit;
    state.wet=shower>0.25 && !summit;
    state.raining=rain.visible && shower>0.25;
    if (rain.visible) {
      if(seconds>=sampleAt || lastFocus.distanceToSquared(focus)>4){
        lastFocus.copy(focus);
        sampleAt=seconds+0.24;
        const nearest=[];
        for(const {parent,position} of lanterns){
          if(!parent.visible)continue;
          parent.localToWorld(world.copy(position));
          if(world.distanceToSquared(focus)<900)nearest.push(world.clone());
        }
        nearest.sort((a,b)=>a.distanceToSquared(focus)-b.distanceToSquared(focus));
        lights.forEach((light,i)=>nearest[i]?light.copy(nearest[i]):light.set(0,-1000,0));
      }
      rain.position.set(focus.x,focus.y-1,focus.z);
      rain.material.opacity=0.44*shower;
      for (let i=0;i<drops.length;i+=6) {
        drops[i+1]=(drops[i+1]+20-dt*17)%20;
        drops[i+4]=drops[i+1]-0.64;
        drops[i]=(drops[i]+24+dt*2)%48-24;
        drops[i+3]=drops[i]+0.074;
      }
      positions.needsUpdate=true;
    }
    const stamp=new Date(Math.floor(state.hour*60)*60000).toISOString().slice(11,16);
    const label=stamp+'   ·   '+current;
    status.hidden=!started||summit;
    if (lastLabel!==label) {
      status.textContent=label;
      lastLabel=label;
    }
  }
  return Object.assign(state,{update});
}
