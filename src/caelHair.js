import * as THREE from 'three';
import {mesh,oval,batchParts} from './modeling.js';

export function addCaelHair(head){
  const hair=new THREE.Group();
  head.add(hair);
  hair.scale.set(1.07,1,1.075);
  const black=new THREE.MeshStandardMaterial({color:0x161518,roughness:0.75});
  const sheen=new THREE.MeshStandardMaterial({color:0x222022,roughness:0.71});
  oval(hair,black,0,0.099,-0.009,0.158,0.134,0.18);
  oval(hair,black,0,0.033,-0.082,0.146,0.151,0.118);

  // Underlayers cover the hairline beneath the parted fringe.
  oval(hair,black,-0.05,0.135,0.088,0.097,0.071,0.077);
  oval(hair,black,0.078,0.132,0.079,0.071,0.057,0.079);
  for(const side of [-1,1]){
    oval(hair,black,side*0.126,0.086,0.066,0.042,0.108,0.091);
  }

  // Flatten the lock along the scalp normal and taper it to a curved tip.
  function lock(points,width,material=black){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const geometry=new THREE.TubeGeometry(path,20,1,12);
    const position=geometry.attributes.position;
    const normal=new THREE.Vector3(),across=new THREE.Vector3();
    for(let i=0;i<=20;i++){
      const t=i/20,center=path.getPointAt(t),tangent=path.getTangentAt(t);
      normal.copy(center);
      normal.y-=0.04;
      across.crossVectors(normal,tangent).normalize();
      normal.crossVectors(tangent,across).normalize();
      const radius=width*(0.42+1.07*Math.sin(Math.PI*t))*(1-t)**0.76;
      for(let j=0;j<=12;j++){
        const angle=j*Math.PI/6;
        const v=center.clone().addScaledVector(across,radius*Math.cos(angle))
          .addScaledVector(normal,radius*0.44*Math.sin(angle));
        position.setXYZ(i*13+j,v.x,v.y,v.z);
      }
    }
    geometry.computeVertexNormals();
    mesh(hair,geometry,material);
  }

  // The part sits to the right of centre. Leave a triangular opening over the brow.
  const part=[0.044,0.214,0.084];
  lock([part,[-0.041,0.203,0.143],[-0.114,0.149,0.152],[-0.154,0.084,0.126]],0.047,sheen);
  lock([part,[0.105,0.175,0.135],[0.148,0.105,0.111],[0.182,0.054,0.046]],0.046);
  lock([part,[-0.019,0.176,0.164],[-0.063,0.107,0.19],[-0.059,0.021,0.184]],0.048);
  lock([part,[0.045,0.167,0.157],[0.064,0.098,0.185],[0.082,0.034,0.18]],0.036);
  lock([part,[0.022,0.184,0.146],[-0.018,0.102,0.195],[-0.023,-0.005,0.204]],0.064);
  lock([part,[-0.046,0.185,0.153],[-0.087,0.111,0.17],[-0.093,0.016,0.172]],0.048,sheen);
  lock([part,[-0.092,0.182,0.109],[-0.14,0.084,0.123],[-0.147,-0.032,0.132]],0.045);
  lock([part,[0.072,0.17,0.145],[0.091,0.102,0.164],[0.131,0.012,0.147]],0.044);
  lock([part,[0.121,0.178,0.091],[0.145,0.083,0.122],[0.134,-0.042,0.149]],0.039,sheen);
  lock([part,[0.046,0.229,0.037],[0.018,0.258,0.02],[-0.01,0.272,0.018]],0.022);
  lock([part,[-0.018,0.232,0.024],[-0.082,0.232,0.01],[-0.123,0.253,0]],0.031);
  lock([part,[-0.061,0.218,0.066],[-0.143,0.186,0.046],[-0.218,0.183,0.022]],0.041);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const y=0.14-0.079*i;
      lock([[side*0.06,y+0.061,0.037],[side*0.133,y+0.028,0.057],
        [side*0.166,y-0.033,0.031],[side*(0.211-i*0.012),y-0.053,0.013]],0.047);
    }
    lock([[side*0.105,0.147,0.088],[side*0.147,0.075,0.099],
      [side*0.154,0.006,0.094],[side*0.126,-0.077,0.119]],0.034);
  }
  for(let i=-7;i<=7;i++){
    const angle=i*0.199,x=Math.sin(angle),z=-Math.cos(angle);
    lock([[0.037,0.21,0],[0.125*x,0.184,0.154*z],[0.156*x,0.054,0.204*z],
      [0.164*x, -0.117+0.031*Math.sin(i*4),0.188*z]],0.043,i%4===1?sheen:black);
    lock([[0.12*x,0.104,0.133*z],[0.15*x,0.012,0.175*z],
      [0.13*x-0.014,-0.137+0.025*Math.cos(i*2),0.154*z]],0.036);
  }
  batchParts(hair);
}
