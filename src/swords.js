import * as THREE from 'three';
import {batchParts, mesh, sweep, oval, leather} from './modeling.js';
import {createSoilMaps} from './surfaces.js';

const designs = {
  jian: {
    steel: 0xd9efff, trim: 0xb3cddd, light: 0x51eabf,
    profile: [[.18,.096],[.265,.073],[.34,.096],[.43,.074],[1.39,.058],[1.51,.042],[1.65,0]]
  },
  cleaver: {
    steel: 0x44353b, trim: 0x594342, light: 0xff5517,
    profile: [[.18,.096],[.33,.162],[.44,.126],[1.42,.16],[1.58,.19],[1.79,.094],[1.88,0]]
  },
  sabre: {
    steel: 0x76c7de, trim: 0x67bdb8, light: 0x26eaff,
    profile: Array.from({length:25}, (_,i)=>{
      const t=i/24;
      return [.18+1.33*t,(.059+.031*t)*Math.min(1,6*(1-t)),-.33*t*t];
    })
  }
};

// Separate strips keep crisp bevel normals along both cutting edges.
function bladeFaces(rings,outer){
  const positions=[],uv=[],indices=[];
  const fractions=outer?[[-1,-.71],[.71,1]]:[[-.71,0],[0,.71]];
  for(const face of [-1,1]){
    for(const pair of fractions){
      rings.forEach(([y,width,depth,x],i)=>{
        const start=positions.length/3;
        for(const f of pair){
          const h=Math.abs(f)===1?0:f===0?1:.64;
          positions.push(x+width*f,y,depth*face*h);
          uv.push((f+1)/2,y*1.65);
        }
        if(i){
          const a=start-2,b=start-1,c=start,d=start+1;
          indices.push(...(face===1?[a,b,c,b,d,c]:[a,c,b,b,c,d]));
        }
      });
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const templates = new Map();
function forge(id){
  const design=designs[id];
  const blade=new THREE.Group();
  blade.name=id;
  const metal=new THREE.MeshStandardMaterial({
    ...createSoilMaps('forged'), color:design.steel, metalness:.68, roughness:.31,
    normalScale:new THREE.Vector2(.26,.26), flatShading:true
  });
  const trim=metal.clone();
  trim.color.set(design.trim);
  trim.roughness=.43;
  const glow=new THREE.MeshStandardMaterial({
    color:design.light,emissive:design.light,emissiveIntensity:.76
  });
  const length=id==='cleaver' ? .47 : .36;
  const bottom=.17-length;
  const wrap=leather.clone();
  wrap.color.set(id==='jian'?0xc7dbe5:id==='sabre'?0x124558:0x512d23);
  mesh(blade,new THREE.CylinderGeometry(.035,.036,length,16),wrap,0,.17-length/2);
  for(let i=0;i<=10;i++){
    const band=mesh(blade,new THREE.TorusGeometry(.036,.005,6,20),trim,0,bottom+i*length/10);
    band.rotation.x=Math.PI/2;
    band.rotation.z=i===0||i===10?0:.26;
  }
  const depth=id==='cleaver' ? .055:.032;
  const rings=design.profile.map(([y,w,x=0])=>[y,w,w?depth:0,x]);
  const edge=metal.clone();
  edge.color.set(id==='cleaver'?0xac9590:0xe5ffff);
  edge.metalness=.48;
  edge.roughness=.21;
  edge.emissive.set(id==='cleaver'?0x261514:id==='sabre'?0x357b85:0x344452);
  metal.emissive.set(id==='sabre'?0x125763:id==='jian'?0x1a2538:0x130c0c);
  mesh(blade,bladeFaces(rings,false),metal).name="Fuller";
  mesh(blade,bladeFaces(rings,true),edge);
  for(const side of [-1,1]){
    const line=rings.slice(0,-1).map(([y,,,x])=>[x,y,side*depth]);
    if(id==='cleaver'){
      const fissure=[];
      for(let i=0;i<22;i++){
        const x=.032*Math.sin(i*2.4), y=.22+.073*i;
        const z=side*depth*(1-Math.abs(x)/.3);
        fissure.push([x,y,z]);
        if(i%4===1 && i<20){
          const sign=i%8===1?1:-1;
          sweep(blade,glow,[[x,y,z],[sign*.066,y+.047,side*.044],[sign*.122,y+.132,side*.016]],[.01,.006,.001]);
        }
      }
      for(let j=1;j<fissure.length;j++){
        const a=fissure[j-1], b=fissure[j];
        const midpoint=a.map((v,k)=>(v+b[k])*.5);
        sweep(blade,glow,[a,midpoint,b],[.017-j*.00052,.012-j*.00036,.017-j*.00052],7,3);
      }
    }else if(id==='jian'){
      for(let i=0;i<8;i++){
        const y=.26+i*.138;
        sweep(blade,trim,[[0,y,side*.033],[.026,y+.06,side*.024],[0,y+.103,side*.033],[-.019,y+.076,side*.026],[0,y+.061,side*.033]],
          [.005,.006,.004,.003,.001]);
      }
    }else{
      sweep(blade,glow,line,[.014,.008,.002],8,36);
    }
    if(id==='jian'){
      sweep(blade,trim,[[0,.16,0],[side*.12,.21,0],[side*.22,.15,0],[side*.245,.09,0]],
        [.052,.034,.025,.003]);
      mesh(blade,new THREE.TorusGeometry(.055,.012,8,24),trim,side*.133,.151,0);
    }else if(id==='cleaver'){
      sweep(blade,trim,[[0,.16,0],[side*.19,.125,0],[side*.29,.25,0]],
        [.074,.062,.005],6);
      mesh(blade,new THREE.OctahedronGeometry(.048),glow,side*.185,.13,.035);
    }else{
      sweep(blade,trim,[[0,.17,0],[side*.12,.19,0],[side*.22,.29,0]],
        [.043,.035,.002]);
    }
  }
  if(id==='sabre'){
    const gilt=trim.clone();
    gilt.color.set(0xf5cd8a);
    for(const side of [-1,1]){
      sweep(blade,trim,[[0,.19,0],[side*.09,.15,0],[side*.18,.14,0],[side*.208,.21,0],[side*.16,.22,0]],
        [.052,.038,.021,.016,.004]);
      sweep(blade,gilt,[[0,.16,side*.038],[-.052,.24,side*.03],[.006,.34,side*.034],[.02,.49,side*.031]],
        [.021,.018,.011,.001]);
      for(let j=0;j<4;j++)oval(blade,gilt,0,-.13+j*.072,side*.036,.01,.01,.009);
    }
    oval(blade,glow,0,bottom-.09,0,.035,.074,.031);
    sweep(blade,trim,[[.15,.21,0],[.18,.035,0],[.12,-.145,0],[0,bottom,0]],
      [.029,.021,.014,.028]);
  }
  oval(blade,trim,0,.17,0,.108,.086,.064);
  if(id==='cleaver'){
    for(const side of [-1,1]){
      mesh(blade,new THREE.BoxGeometry(.145,.145,.032),trim,0,.17,side*.064).rotation.z=Math.PI/4;
      mesh(blade,new THREE.OctahedronGeometry(.078),glow,0,.17,side*.081);
    }
  }else{
    oval(blade,glow,0,.17,0,.053,.068,.076);
  }
  mesh(blade,new THREE.OctahedronGeometry(.066),trim,0,bottom-.024,0);
  if(id==='jian'){
    mesh(blade,new THREE.TorusGeometry(.055,.012,8,24),trim,0,bottom-.09,0);
    sweep(blade,trim,[[0,bottom-.14,0],[.074,bottom-.19,0],[.13,bottom-.13,0]],[.008,.008,.008]);
    oval(blade,glow,.13,bottom-.13,0,.033,.039,.033);
    for(let i=-3;i<=3;i++){
      sweep(blade,wrap,[[.13,bottom-.13,0],[.23+i*.009,bottom-.025,0],[.19+i*.008,.15,i*.009],[.245+i*.009,.36+i*.018,0]],
        [.012,.018,.009,.001]);
    }
  }else{
    mesh(blade,new THREE.OctahedronGeometry(.045),glow,0,bottom-.064,0);
  }
  for(const part of blade.children){
    const geometry=part.geometry;
    if(!geometry.index)geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i));
  }
  batchParts(blade);
  return blade;
}

// The handle runs along local Z through the centre of the curled fingers.
export function swordHand(wrist,skin,support=false){
  const fist=new THREE.Group();
  fist.position.set(-.019,-.132,.012);
  if(support){
    fist.scale.x=-1;
    fist.position.x=.019;
  }
  wrist.add(fist);
  oval(fist,skin,.043,.042,0,.062,.089,.098);
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.043;
    sweep(fist,skin,[[.065,.012,z],[.037,-.05,z],[-.032,-.052,z],[-.056,.01,z],[-.027,.046,z]],
      [.025,.025,.023,.021,.012]);
  }
  sweep(fist,skin,[[.056,.077,.043],[-.014,.071,.086],[-.069,.028,.057],[-.068,-.009,.025]],
    [.04,.033,.025,.014]);
  batchParts(fist);
  const weapons=new Map();
  let current;
  return (id,infusion,time)=>{
    fist.visible=!!id;
    if(support || !id)return;
    if(current?.name!==id){
      if(current)fist.remove(current);
      if(!templates.has(id))templates.set(id,forge(id));
      if(!weapons.has(id)){
        const model=templates.get(id).clone();
        const fuller=model.getObjectByName('Fuller');
        fuller.material=fuller.material.clone();
        model.rotation.x=Math.PI/2;
        weapons.set(id,model);
      }
      current=weapons.get(id);
      fist.add(current);
    }
    const metal=current.getObjectByName('Fuller').material;
    if(infusion){
      metal.emissive.set(infusion==='core'?0xff4204:0x64caff);
      metal.emissiveIntensity=1.25+.65*Math.sin(time*16);
    }else{
      metal.emissive.copy(templates.get(id).getObjectByName('Fuller').material.emissive);
      metal.emissiveIntensity=1;
    }
  };
}

// Both wrists follow the same handle in chest space. Bend elbows outwards
// and solve the shoulder and forearm from their actual rest lengths.
export function greatswordPose(joint){
  const arms=['L','R'].map(side=>({
    upper:joint('Shoulder.'+side),lower:joint('Elbow.'+side),wrist:joint('Wrist.'+side)
  }));
  const axis=new THREE.Vector3(),bend=new THREE.Vector3(),target=new THREE.Vector3();
  const dir=new THREE.Vector3(),rest=new THREE.Vector3();
  const grip=new THREE.Quaternion(),inverse=new THREE.Quaternion();
  const angles=new THREE.Euler(0,0,0,'YXZ');
  return (weight,cut,guard,overhead,time)=>{
    const pitch=guard?-1.05:.25-weight*(.45+cut*(overhead?2.1:.8));
    const yaw=guard?-.75:weight*cut*(overhead ? .12:2);
    grip.setFromEuler(angles.set(pitch,yaw,0));
    arms.forEach(({upper,lower,wrist},i)=>{
      const side=i?-1:1;
      target.set(side*.019,.132,i?-.21:-.012).applyQuaternion(grip);
      target.x+=.035+Math.sin(yaw)*.17;
      target.y+=(guard?-.21:-.43)+weight*(.36+(overhead ? .54:.25)*cut)+.009*Math.sin(time*2);
      target.z+=.45+.045*weight;
      axis.subVectors(target,upper.position);
      const a=lower.position.length(),b=wrist.position.length();
      const d=THREE.MathUtils.clamp(axis.length(),Math.abs(a-b)+.001,a+b-.001);
      axis.normalize();
      bend.set(side,-.7,-.4);
      bend.addScaledVector(axis,-bend.dot(axis)).normalize();
      const projected=(a*a+d*d-b*b)/(2*d);
      dir.copy(axis).multiplyScalar(projected).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-projected*projected)));
      upper.quaternion.setFromUnitVectors(rest.copy(lower.position).normalize(),dir.clone().normalize());
      dir.negate().addScaledVector(axis,d).applyQuaternion(inverse.copy(upper.quaternion).invert()).normalize();
      lower.quaternion.setFromUnitVectors(rest.copy(wrist.position).normalize(),dir);
      wrist.quaternion.multiplyQuaternions(upper.quaternion,lower.quaternion).invert().multiply(grip);
    });
  };
}
