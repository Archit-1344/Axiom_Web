import * as THREE from 'three';
import {mesh,oval,loft,sweep,batchParts,leather,steel,gold,silk} from './modeling.js';

const cloth=color=>new THREE.MeshStandardMaterial({...silk,color,roughness:0.82});
const copper=cloth(0x8b361c),ginger=cloth(0xb34a24),brown=cloth(0x51372b);
const wool=cloth(0xe9ddc6),navy=cloth(0x24263f),slate=cloth(0x646771);
const charcoal=cloth(0x292930),scarf=cloth(0x786350);
const dark=new THREE.MeshStandardMaterial({color:0x19151a,roughness:0.4});
const lens=new THREE.MeshPhysicalMaterial({color:0x3a4147,clearcoat:1,roughness:0.18});
const gem=new THREE.MeshStandardMaterial({color:0x73d4ff,emissive:0x1587db,emissiveIntensity:1.6});
const amber=cloth(0xd58c26);
const glint=new THREE.MeshBasicMaterial({color:0xffffff});
const box=(parent,mat,x,y,z,w,h,d)=>mesh(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
const ring=(parent,mat,x,y,z,r,t)=>mesh(parent,new THREE.TorusGeometry(r,t,8,32),mat,x,y,z);

function cross(parent,mat,x,y,z,size){
  box(parent,mat,x,y,z,size*0.18,size,size*0.1);
  box(parent,mat,x,y+size*0.1,z,size*0.72,size*0.18,size*0.11);
}

function eyes(head,face,iris,x,y,z,size){
  const pair=new THREE.Group();
  head.add(pair);
  pair.position.y=y;
  face.eyes=pair;
  for(const s of [-1,1]){
    const eye=new THREE.Group();
    pair.add(eye);
    eye.position.set(s*x,0,z);
    eye.rotation.y=s*0.24;
    eye.scale.setScalar(size);
    oval(eye,wool,0,0,0,0.035,0.02,0.012);
    oval(eye,iris,0,0,0.009,0.016,0.019,0.006);
    oval(eye,dark,0,0.002,0.013,0.009,0.013,0.004);
    oval(eye,glint,-0.005,0.009,0.017,0.004,0.004,0.002);
    sweep(eye,dark,[[-s*0.034,0,0],[-s*0.012,0.019,0.009],[s*0.016,0.019,0.01],[s*0.042,0.013,0]],[0.001,0.004,0.004,0.001]);
    batchParts(eye);
  }
}

function braid(head,x,y,z,length,radius){
  for(let strand=0;strand<3;strand++){
    const path=[];
    for(let j=0;j<=24;j++){
      const angle=j*Math.PI/6+strand*2*Math.PI/3;
      path.push([x+Math.sin(angle)*radius*0.54,y-length*j/24,z+Math.cos(angle)*radius*0.42]);
    }
    sweep(head,strand===1?ginger:copper,path,[radius*0.72,radius*0.62,radius*0.48],9,48);
  }
  mesh(head,new THREE.CylinderGeometry(radius*1.08,radius,0.046,20),gold,x,y-length,z);
  sweep(head,copper,[[x,y-length,z],[x,y-length-0.054,z+0.015],[x-0.02,y-length-0.12,z]],[radius*0.7,radius,0.001]);
}

function smithHead(h,face){
  eyes(h,face,brown,0.056,-0.014,0.183,0.88);
  oval(h,copper,0,0.111,-0.062,0.18,0.153,0.183);
  oval(h,copper,0,-0.089,-0.125,0.191,0.231,0.119);
  for(let i=-4;i<=4;i++){
    const x=i*0.032, crest=0.22+0.058*Math.cos(i*0.39);
    sweep(h,i%2?ginger:copper,[[x,0.104,0.149],[x,crest,0.06],[x+0.044,crest+0.021,-0.082],
      [x+0.09,0.219+0.026*Math.sin(i),-0.19]],[0.029,0.056,0.048,0.001]);
  }
  mesh(h,loft([[0.069,0.18,0.19],[0.119,0.184,0.19]]),leather);
  box(h,leather,0,0.109,0.201,0.16,0.034,0.026);
  oval(h,copper,0,-0.209,0.138,0.164,0.151,0.105);
  for(const s of [-1,1]){
    ring(h,leather,s*0.083,0.112,0.193,0.065,0.022);
    ring(h,gold,s*0.083,0.112,0.215,0.061,0.008);
    oval(h,lens,s*0.083,0.112,0.213,0.059,0.059,0.011);
    sweep(h,copper,[[s*0.012,0.004,0.19],[s*0.061,0.021,0.193],[s*0.124,0.04,0.145]],[0.009,0.021,0.003]);
    for(let i=0;i<5;i++){
      const y=-0.026-i*0.043;
      sweep(h,i%2?copper:ginger,[[s*0.124,y,0.074],[s*0.177,y-0.082,0.021],
        [s*(0.22+i*0.013),y-0.117,-0.095]],[0.049,0.042,0.001]);
    }
    sweep(h,copper,[[0,-0.073,0.212],[s*0.073,-0.085,0.229],[s*0.109,-0.142,0.22]],[0.02,0.038,0.029]);
    braid(h,s*0.114,-0.132,0.231,0.269,0.032);
    braid(h,s*0.174,-0.09,0.069,0.199,0.023);
  }
  for(let i=-2;i<=2;i++){
    sweep(h,i%2?copper:ginger,[[0.05*i,0.145,0.092],[0.056*i,0.243,0.063],
      [0.065*i+0.036,0.29,0.02],[0.089*i+0.085,0.345-0.026*Math.abs(i),-0.032]],
      [0.044,0.05,0.031,0.001]);
  }
  braid(h,0,-0.232,0.223,0.24,0.063);
}

function sisterHead(h,face){
  eyes(h,face,gem,0.057,-0.015,0.182,1.08);
  oval(h,navy,0,0.108,-0.033,0.189,0.171,0.218);
  mesh(h,loft([[-0.59,0.415,0.103,0,-0.233],[-0.34,0.279,0.124,0,-0.181],
    [0.104,0.187,0.149,0,-0.058],[0.245,0.112,0.109,0,-0.04]],0.045,72),navy);
  mesh(h,loft([[0.106,0.174,0.198],[0.172,0.176,0.187],[0.213,0.154,0.151]],0.006),wool);
  cross(h,steel,0,0.155,0.192,0.069);
  for(const s of [-1,1]){
    sweep(h,brown,[[s*0.085,0.15,0.132],[s*0.139,0.05,0.128],[s*0.146,-0.093,0.095],
      [s*0.114,-0.21,0.119]],[0.044,0.034,0.021,0.001]);
    sweep(h,navy,[[s*0.124,0.211,0.062],[s*0.17,0.09,0.054],[s*0.192,-0.156,-0.024],
      [s*0.366,-0.548,-0.18]],[0.032,0.035,0.037,0.048]);
    sweep(h,gold,[[s*0.177,0.056,0.081],[s*0.205,-0.166,0.006],[s*0.377,-0.543,-0.136]],[0.004,0.005,0.006]);
    sweep(h,brown,[[s*0.019,0.028,0.194],[s*0.058,0.038,0.186],[s*0.1,0.028,0.159]],[0.002,0.004,0.001]);
  }
  sweep(h,brown,[[-0.071,0.113,0.17],[-0.021,0.094,0.196],[0.074,0.018,0.194]],[0.026,0.035,0.001]);
  sweep(h,brown,[[-0.058,0.114,0.173],[0.069,0.088,0.177],[0.134,0.03,0.141]],[0.023,0.039,0.001]);
}

function wolfHead(h,face){
  oval(h,slate,0,0.032,-0.02,0.211,0.226,0.202);
  oval(h,wool,0,-0.098,0.129,0.166,0.12,0.132);
  eyes(h,face,amber,0.079,0.018,0.177,1.23);
  for(const s of [-1,1]){
    mesh(h,loft([[0.123,0.093,0.06],[0.251,0.072,0.041,s*0.026],[0.379,0.002,0.002,s*0.076]]),slate,s*0.119,0,-0.028);
    mesh(h,loft([[0.179,0.059,0.012],[0.25,0.046,0.011,s*0.026],[0.341,0.001,0.001,s*0.064]]),wool,s*0.12,0,0.014);
    oval(h,wool,s*0.103,-0.016,0.123,0.091,0.084,0.055);
    sweep(h,charcoal,[[s*0.039,0.054,0.18],[s*0.088,0.071,0.17],[s*0.145,0.065,0.126]],[0.004,0.01,0.002]);
    for(let i=0;i<6;i++){
      const y=0.093-i*0.043;
      sweep(h,i===3||i===4?wool:slate,[[s*0.128,y,0.074],[s*0.194,y-0.044,0.048],
        [s*(0.239+0.045*Math.sin(i*0.71)),y-0.058,0]],[0.061,0.042,0.001]);
    }
    oval(h,wool,s*0.038,-0.105,0.267,0.066,0.063,0.112);
    sweep(h,dark,[[0,-0.152,0.355],[s*0.07,-0.149,0.31],[s*0.122,-0.115,0.204]],[0.003,0.004,0.001]);
  }
  sweep(h,slate,[[0,0.083,0.131],[0,-0.012,0.185],[0,-0.074,0.321]],[0.076,0.059,0.04]);
  oval(h,dark,0,-0.084,0.373,0.049,0.033,0.027);
  for(let i=-2;i<=2;i++)sweep(h,slate,[[i*0.034,0.17,0.038],[i*0.041,0.238,0],[i*0.05+0.038,0.273,-0.042]],[0.05,0.022,0.001]);
}

export function styleHead(head,face,def){
  const wolf=def.kind==='wolf';
  for(const part of ['Hair','Eye','Brow'])head.getObjectByName(part).visible=false;
  if(wolf)face.skin.visible=false;
  head.scale.setScalar(def.smith?1.21:1.12);
  const detail=new THREE.Group();
  head.add(detail);
  if(wolf)wolfHead(detail,face);
  else if(def.smith)smithHead(detail,face);
  else sisterHead(detail,face);
  batchParts(detail);
}

function book(parent,x,y,z){
  box(parent,wool,x,y,z,0.18,0.256,0.058);
  for(const side of [-1,1])box(parent,brown,x,y,z+side*0.035,0.199,0.27,0.016);
  box(parent,leather,x-0.098,y,z,0.025,0.27,0.084);
  for(const side of [-1,1]){
    box(parent,gold,x+side*0.089,y,z+0.046,0.009,0.25,0.008);
    box(parent,gold,x,y+side*0.12,z+0.046,0.182,0.009,0.008);
  }
  ring(parent,gold,x,y,z+0.053,0.044,0.006);
  mesh(parent,new THREE.OctahedronGeometry(0.037),gem,x,y,z+0.057);
}

export function sisterHabit(body){
  mesh(body,loft([[0.11,0.562,0.458],[0.61,0.454,0.39],[1.28,0.348,0.262],[1.5,0.299,0.211]],0.034,80),navy);
  mesh(body,loft([[0.107,0.573,0.467],[0.14,0.569,0.464]]),gold);
  mesh(body,loft([[1.908,0.484,0.288],[2.07,0.451,0.27],[2.24,0.171,0.157]],0.015,64),navy);
  mesh(body,loft([[1.9,0.494,0.299],[1.932,0.489,0.297]]),gold);
  mesh(body,loft([[2.026,0.38,0.272],[2.165,0.347,0.224],[2.245,0.156,0.15]],0.01),wool);
  for(const s of [-1,1]){
    mesh(body,loft([[0.119,0.116,0.038,s*0.255,0.398],[0.54,0.065,0.028,s*0.195,0.355],
      [1.22,0.003,0.004,s*0.123,0.25]]),wool);
    sweep(body,gold,[[s*0.14,0.131,0.462],[s*0.121,0.58,0.393],[s*0.108,1.25,0.26],
      [s*0.105,1.54,0.205],[s*0.143,1.91,0.279]],[0.012,0.011,0.009,0.011,0.012]);
    sweep(body,steel,[[s*0.124,2.21,0.165],[s*0.094,2.038,0.272],[0,1.938,0.312]],[0.006,0.005,0.006]);
  }
  // Pair the central cross with embroidered scrolls along the habit hem.
  for(const side of [-1,1]){
    for(const [x,y,z,radius] of [[0.08,0.226,0.465,0.038],[0.415,0.231,0.306,0.047],[0.469,0.274,0.234,0.026]]){
      const stitches=[];
      for(let i=0;i<=16;i++){
        const angle=i*0.48;
        const r=radius*(1-i/19);
        const dx=r*Math.cos(angle);
        stitches.push([side*(x+dx),y+r*Math.sin(angle),z-dx*x/0.42]);
      }
      sweep(body,gold,stitches,[0.007,0.005,0.002],6,24);
    }
    ring(body,gold,side*0.289,1.985,0.238,0.022,0.005);
  }
  ring(body,gold,0,0.354,0.458,0.061,0.007);
  cross(body,wool,0,1.849,0.306,0.18);
  cross(body,gold,0,0.339,0.46,0.203);
  book(body,0.245,1.296,0.227);
}

export function smithGear(body){
  box(body,brown,0,1.686,0.266,0.329,0.173,0.041);
  box(body,leather,0,1.46,0.261,0.57,0.126,0.05);
  box(body,steel,0,1.46,0.292,0.151,0.112,0.023);
  box(body,brown,0,1.46,0.308,0.118,0.077,0.014);
  for(const s of [-1,1]){
    box(body,steel,s*0.184,1.986,0.229,0.087,0.071,0.025);
    box(body,leather,s*0.184,1.986,0.249,0.057,0.048,0.019);
    oval(body,gold,s*0.141,1.742,0.291,0.011,0.011,0.009);
    box(body,leather,s*0.316,1.336,0.115,0.123,0.185,0.145);
    oval(body,gold,s*0.316,1.35,0.197,0.014,0.014,0.01);
  }
  for(const s of [-1,1]){
    sweep(body,steel,[[-0.223+s*0.044,1.54,0.286],[-0.223+s*0.054,1.441,0.309],
      [-0.223-s*0.018,1.348,0.322],[-0.223-s*0.069,1.008,0.33]],[0.012,0.018,0.016,0.011]);
  }
  oval(body,gold,-0.223,1.37,0.341,0.023,0.023,0.01);
  mesh(body,new THREE.CylinderGeometry(0.022,0.026,0.4,12),brown,0.21,1.225,0.313);
  box(body,steel,0.21,1.406,0.321,0.171,0.079,0.087);
}

export function wolfGear(body){
  mesh(body,loft([[2.014,0.317,0.232],[2.087,0.396,0.248],[2.236,0.214,0.182]],0.05),scarf);
  for(let i=0;i<3;i++){
    sweep(body,scarf,[[-0.298,2.144,0],[-0.215,2.066,0.186],[-0.064,1.914+i*0.051,0.246],
      [0.213,2.056+i*0.034,0.197],[0.29,2.148,0]],[0.039,0.058,0.057,0.052,0.031]);
  }
  sweep(body,scarf,[[0.16,2.123,0.164],[0.203,1.921,0.22],[0.177,1.657,0.195]],[0.065,0.057,0.043]);
  for(const s of [-1,1]){
    sweep(body,leather,[[s*0.249,1.593,0.086],[s*0.26,1.95,0.164],[s*0.254,2.193,0],
      [s*0.224,1.94,-0.25]],[0.027,0.034,0.041,0.037]);
    oval(body,steel,s*0.251,1.93,0.196,0.036,0.036,0.017);
  }
  for(let i=0;i<3;i++)oval(body,gold,0,1.65+i*0.106,0.209+i*0.012,0.019,0.019,0.012);
  mesh(body,loft([[1.181,0.355,0.241],[1.37,0.335,0.214],[1.44,0.272,0.19]],0.028),charcoal);
  box(body,brown,0,1.75,-0.321,0.54,0.61,0.249);
  oval(body,leather,0,1.986,-0.34,0.288,0.121,0.161);
  box(body,leather,0,1.671,-0.466,0.34,0.238,0.092);
  oval(body,gold,0,1.74,-0.518,0.027,0.027,0.012);
  sweep(body,slate,[[0,1.257,-0.189],[0.11,0.956,-0.482],[0.37,0.665,-0.648],
    [0.618,0.614,-0.683]],[0.072,0.122,0.144,0.086],16,24);
  sweep(body,wool,[[0.565,0.625,-0.683],[0.696,0.658,-0.679],[0.84,0.615,-0.654]],[0.101,0.077,0.001]);
  sweep(body,leather,[[0.231,1.546,0.13],[0.397,1.078,-0.044],[0.58,0.736,-0.27]],[0.039,0.049,0.018]);
  sweep(body,brown,[[0.262,1.442,0.113],[0.22,1.562,0.175],[0.18,1.696,0.237]],
    [0.027,0.024,0.031]);
  oval(body,steel,0.179,1.703,0.241,0.036,0.035,0.032);
  box(body,leather,-0.297,1.383,0.138,0.127,0.204,0.12);
  box(body,brown,-0.297,1.429,0.207,0.137,0.087,0.036);
  oval(body,gold,-0.297,1.417,0.231,0.014,0.014,0.009);
  box(body,steel,0.268,1.437,0.093,0.19,0.034,0.055).rotation.z=0.37;
}

export function sleeves(arm,def,skin){
  if(def.name==='SISTER'){
    mesh(arm,loft([[-0.881,0.172,0.163,0,0.077],[-0.749,0.16,0.163,0,0.06]]),wool);
    for(const y of [-0.88,-0.762])mesh(arm,loft([[y,0.176,0.169],[y+0.016,0.176,0.169]]),gold,0,0,0.074);
    return;
  }
  const hide=def.smith?skin:slate;
  mesh(arm,loft([[-0.864,0.094,0.109,0,0.077],[-0.648,0.14,0.148,0,0.04],
    [-0.445,0.143,0.152],[-0.286,0.151,0.154]]),hide);
  mesh(arm,loft([[-0.425,0.165,0.175],[-0.348,0.181,0.18],[-0.265,0.151,0.159],
    [-0.06,0.167,0.165],[0.05,0.142,0.148],[0.122,0,0]],0.046),def.smith?scarf:wool);
  if(def.smith)mesh(arm,loft([[-0.93,0.116,0.136,0,0.081],[-0.786,0.14,0.147,0,0.058],
    [-0.63,0.15,0.158,0,0.04]]),leather);
}

export function paws(leg){
  mesh(leg,loft([[-1.255,0.108,0.12],[-1.137,0.111,0.121],[-0.941,0.137,0.151]]),leather);
  for(let j=0;j<4;j++){
    const y=-0.939+j*0.046;
    mesh(leg,loft([[y,0.123,0.134],[y+0.04,0.118,0.132]]),scarf);
  }
  oval(leg,slate,0,-1.269,0.062,0.11,0.095,0.145);
  for(let i=-1;i<=1;i++){
    oval(leg,slate,i*0.065,-1.286,0.164,0.052,0.073,0.112);
    sweep(leg,dark,[[i*0.065,-1.296,0.236],[i*0.065,-1.309,0.277],
      [i*0.068,-1.354,0.306]],[0.026,0.019,0.001]);
  }
}

export function sisterProps(group){
  const right=group.getObjectByName('Wrist.R');
  const bookStand=new THREE.Group();
  right.add(bookStand);
  bookStand.position.set(-0.077,-0.16,0.16);
  bookStand.rotation.x=4.21;
  for(const s of [-1,1]){
    const page=new THREE.Group();
    page.rotation.y=-s*0.45;
    bookStand.add(page);
    box(page,brown,s*0.117,0,0,0.234,0.31,0.019);
    box(page,wool,s*0.115,0,0.028,0.222,0.293,0.04);
    cross(page,gold,s*0.117,0,-0.014,0.118);
    for(let i=-3;i<=3;i++)box(page,scarf,s*0.115,i*0.031,0.05,0.156,0.005,0.003);
    batchParts(page);
  }
  group.getObjectByName('Elbow.R').userData.reading=true;
}
