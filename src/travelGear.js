import * as THREE from 'three';
import {mesh, silk} from './modeling.js';
import {brass,ink} from './architecture.js';

// Each row trails the one above it. Project the links back to their rest lengths.
function fabric(chest,width,length,y,z,color,offset) {
  const rows=12;
  const geo=new THREE.PlaneGeometry(width,length,6,rows);
  const cloth=mesh(chest,geo,new THREE.MeshStandardMaterial({...silk,color,side:THREE.DoubleSide}),offset,y,z);
  cloth.frustumCulled=false;
  const points=Array.from({length:rows+1},(_,i)=>new THREE.Vector3(0,-i*length/rows,0));
  const last=points.map(p=>p.clone());
  const velocity=new THREE.Vector3();
  const pos=geo.attributes.position;
  let accumulator=0;
  return (dt,time,speed)=>{
    accumulator+=Math.min(dt,0.08);
    while(accumulator>=1/90){
      accumulator-=1/90;
      for(let i=1;i<=rows;i++){
        const p=points[i], parent=points[i-1];
        velocity.subVectors(p,last[i]).multiplyScalar(0.94);
        last[i].copy(p);
        p.add(velocity);
        p.y-=0.003;
        p.x+=0.00042*Math.sin(time*4-i*0.24);
        p.z=Math.min(-0.006*i,p.z-0.00045-speed*0.00044);
        p.sub(parent).setLength(length/rows).add(parent);
      }
    }
    for(let i=0;i<=rows;i++){
      const p=points[i];
      for(let j=0;j<=6;j++){
        const u=j/6-0.5;
        pos.setXYZ(i*7+j,p.x+width*u*(1+0.32*i/rows),p.y,p.z+width*(0.46*u*u+0.022*Math.cos(j*3+time)));
      }
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
  };
}

export function travelGear(root,chest,joint){
  const coat=fabric(chest,0.85,1.41,0.12,-0.265,0x44382d,0.055);
  const scarf=fabric(chest,0.26,1.26,0.24,-0.35,0x57493a,0.15);
  const wrap=mesh(chest,new THREE.TorusGeometry(0.215,0.033,12,40),
    new THREE.MeshStandardMaterial({...silk,color:0x57493a}),0,0.24,0);
  wrap.rotation.x=Math.PI/2;
  wrap.rotation.y=0.12;
  const umbrella=new THREE.Group();
  joint('Wrist.R').add(umbrella);
  const canopy=new THREE.Group();
  umbrella.add(canopy);
  canopy.position.set(0,0.27,-0.24);
  const glass=new THREE.MeshPhysicalMaterial({transmission:1,roughness:0.045,ior:1.39,thickness:0.012,side:THREE.DoubleSide});
  const cap=mesh(canopy,new THREE.SphereGeometry(1.18,64,16,0,Math.PI*2,0,1.36),glass,0,0.87,0);
  cap.scale.y=0.42;
  cap.castShadow=false;
  const shaft=mesh(umbrella,new THREE.CylinderGeometry(0.018,0.018,1.87,12),brass,0,0.735,-0.108);
  shaft.rotation.x=-0.146;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const path=Array.from({length:12},(_,j)=>{
      const t=1.36*j/11;
      return new THREE.Vector3(1.18*Math.sin(t)*Math.cos(a),0.87+0.49*Math.cos(t),1.18*Math.sin(t)*Math.sin(a));
    });
    mesh(canopy,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),14,0.009,5),ink);
  }
  const bead=glass.clone();
  bead.side=THREE.FrontSide;
  bead.ior=1.333;
  bead.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_fragment>',`
      #include <transmission_fragment>
      vec2 screen=gl_FragCoord.xy/vec2(textureSize(transmissionSamplerMap,0));
      vec2 lens=screen-normal.xy*vec2(.15,.25);
      totalDiffuse=mix(totalDiffuse,texture(transmissionSamplerMap,clamp(lens,.001,.999)).rgb,.9);
    `);
  };
  const drops=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),bead,230);
  const transform=new THREE.Object3D();
  for(let i=0;i<drops.count;i++){
    const t=Math.sqrt(Math.random())*1.35,a=i*2.39996;
    transform.position.set(1.18*Math.sin(t)*Math.cos(a),0.87+0.5*Math.cos(t),1.18*Math.sin(t)*Math.sin(a));
    transform.scale.setScalar(0.009+Math.random()**3*0.026);
    transform.updateMatrix();
    drops.setMatrixAt(i,transform.matrix);
  }
  canopy.add(drops);
  return (dt,time,distance,rain)=>{
    const speed=Math.min(9,distance/Math.max(dt,0.001));
    coat(dt,time,speed);
    scarf(dt,time,speed);
    umbrella.visible=rain;
    if(!rain)return;
    joint('Shoulder.R').rotation.set(-0.4,0,-0.13);
    joint('Elbow.R').rotation.x=-1.62;
    joint('Wrist.R').getWorldQuaternion(umbrella.quaternion).invert();
    umbrella.rotateY(root.rotation.y);
  };
}
