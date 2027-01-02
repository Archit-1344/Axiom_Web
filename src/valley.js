import * as THREE from 'three';
import { createSoilMaps } from './surfaces.js';
import { kit, cedar, stone, point } from './architecture.js';
import { crossingZ } from './cathedral.js';

export const extent = { west:-57, east:218, north:-150, south:55 };
export const hub = [112,crossingZ];
export const mill = [112,-111], pasture = [179,-49], orchard = [112,16], forge = [165,6];
export const trails = [
  [[18,crossingZ],[32,-49],[53,-40],[79,-54],[95,-49],hub],
  [hub,[112,-74],[107,-91],mill],
  [hub,[140,-49],[157,-44],pasture],
  [hub,[112,-23],[117,-9],orchard],
  [hub,[128,-33],[142,-14],forge],
  [mill,[148,-98],[168,-80],pasture,[178,-18],forge,[137,17],orchard],
  [[0,-7],[0,18],[19,21],[35,8],[32,-49]], [[0,18],[0,36]]
];
export const places = [
  ['Orphanage',0,-25], ['Church',0,-54], ['The Well',...hub],
  ['Windmill',...mill], ['Sheepfold',...pasture], ['Orchard',...orchard], ['Smithy',...forge]
];
const segments = trails.flatMap(path => path.slice(1).map(([x,z],i) => {
  const [ax,az] = path[i];
  const dx=x-ax, dz=z-az;
  return { ax,az,dx,dz,len2:dx*dx+dz*dz };
}));

function roadDistance(x,z) {
  let min = Infinity;
  for (const {ax,az,dx,dz,len2} of segments) {
    const t = Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2));
    min = Math.min(min,(x-ax-t*dx)**2+(z-az-t*dz)**2);
  }
  return Math.min(Math.sqrt(min), Math.hypot(x-hub[0],z-hub[1])-9);
}

const smooth = THREE.MathUtils.smoothstep;
const meadow = new THREE.Color(0x8f9d54), dirt = new THREE.Color(0xc3a071);
const dark = new THREE.Color(0x5d773e);
export function buildValley(parent,block,homeAt=()=>-1) {
  // A metre grid with a wide, raised perimeter beyond the walking bounds.
  const width=360, depth=300, west=-100, north=-200, stride=width+1;
  const geo=new THREE.PlaneGeometry(width,depth,width,depth);
  geo.rotateX(-Math.PI/2);
  geo.translate(west+width/2,0,north+depth/2);
  const {position,uv}=geo.attributes;
  const colors=new THREE.BufferAttribute(new Float32Array(position.count*3),3);
  const color = new THREE.Color();
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i), z=position.getZ(i);
    const dist=roadDistance(x,z);
    const ripple=Math.sin(0.38*x+z*0.49)*Math.sin(z*0.27)+0.29*Math.cos(2*x+z);
    const fringe=Math.max(extent.west-x,x-extent.east,extent.north-z,z-extent.south);
    const ridge=smooth(fringe,-15,36)*(32+11*Math.sin(x*0.13+z*0.09)+6*Math.cos(z*0.21-x*0.06));
    const hills=3.6+2.9*Math.sin(x*0.19)*Math.cos(z*0.13)+ripple*0.38;
    // Preserve a level building pad at the mill, cottages and orchard.
    const outskirts=smooth(Math.max(-x-34,-z-126,z-36,x-199),0,19);
    const pass=smooth(x,34,49)*(1-smooth(x,65,82));
    const plaza=(1-smooth(Math.abs(x),24,39))*THREE.MathUtils.clamp((z+14)/7,0,1)*(1-smooth(z,31,43));
    const y=ridge + smooth(dist,3,14)*hills*Math.max(pass,outskirts)
      + pass*(1.1*Math.sin(x*0.14)-0.45) - 0.09 - 1.6*plaza;
    position.setY(i,y);
    uv.setXY(i,x/4,z/4);
    const road=1-smooth(dist+0.42*ripple,1.48,2.94);
    color.copy(meadow).lerp(dark,0.45+0.39*Math.sin(x*0.3)*Math.cos(z*0.23));
    color.lerp(dirt,road).multiplyScalar(1+ripple*0.14-0.16*(1-smooth(Math.abs(dist-1.02),0,0.33)));
    colors.setXYZ(i,color.r,color.g,color.b);
  }
  geo.setAttribute('color',colors);
  geo.computeVertexNormals();
  const ground=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    ...createSoilMaps(),vertexColors:true,roughness:1
  }));
  ground.receiveShadow=true;
  parent.add(ground);
  // Sample the rendered triangles, including the diagonal through each cell.
  function height(x,z) {
    const u=x-west,v=z-north, a=Math.floor(u), b=Math.floor(v);
    const dx=u-a,dz=v-b, i=b*stride+a;
    if (dx+dz<=1) return (1-dx-dz)*position.getY(i)+dx*position.getY(i+1)+dz*position.getY(i+stride);
    return (dx+dz-1)*position.getY(i+stride+1)+(1-dx)*position.getY(i+stride)+(1-dz)*position.getY(i+1);
  }

  let seed=18254;
  const random=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const foliage=new THREE.MeshStandardMaterial({color:0xffffff,flatShading:true});
  const crown=new THREE.IcosahedronGeometry(1,1);
  const cells=new Map();
  const apple=new THREE.IcosahedronGeometry(1,0);
  function cell(x,z) {
    const key=Math.floor(x/60)+','+Math.floor(z/60);
    if (!cells.has(key)) cells.set(key,kit(parent));
    return cells.get(key);
  }
  function tree(x,z,h,fruit=false) {
    const k=cell(x,z);
    const y=height(x,z);
    k.pole(cedar,x,y+h*0.31,z,h*0.04,h*0.66);
    block(x,z,h*0.08,h*0.08,h);
    for (let j=0;j<7;j++) {
      const angle=j*2.4, r=h*(j===6?0:0.225);
      const end=point(x+Math.cos(angle)*r,y+h*(j===6?0.89:0.54+0.25*random()),z+Math.sin(angle)*r);
      k.beam(cedar,point(x,y+h*0.34,z),end,h*0.02);
      k.emit(crown,foliage,end.x,end.y,end.z,h*0.24,h*0.225,h*0.25,angle,
        [0x577139,0x768d3c,0x415e38,0x929e48][j%4]);
      if (fruit) for (let i=0;i<4;i++) {
        k.emit(apple,foliage,end.x+random()-0.5,end.y-h*0.18,end.z+random()-0.5,0.13,0.15,0.13,0,0xce4120);
      }
    }
  }
  for (let i=0;i<520;i++) {
    const x=-65+random()*300,z=-156+random()*221;
    if (roadDistance(x,z)<5 || (x>-38 && x<40 && z>-87 && z<36)) continue;
    if (x>79 && x<199 && z>-134 && z<35) continue;
    tree(x,z,4+random()*8);
    const k=cell(x,z);
    if (i%2) k.emit(k.boulder,stone,x, height(x,z),z,1.3,1,1.6,i,0x756f60);
  }
  for (const x of [94,100,106,123,129]) for (const z of [5,12,20]) tree(x,z,4.7,true);
  for (const [x,z] of [[92,-46],[130,-58],[104,-36],[128,-43],[155,-30],[171,-85],[102,-100],[194,-57]]) tree(x,z,7.6);
  for (const k of cells.values()) k.finish();

  // Grass is batched into cells so the renderer can cull whole fields.
  const blades=new THREE.BufferGeometry();
  const vertices=[];
  for (let j=0;j<5;j++) {
    const x=random()-0.5,z=random()-0.5;
    vertices.push(x-0.055,0,z,x+0.055,0,z,x+0.17,0.26+random()*0.33,z+0.12);
  }
  blades.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  blades.computeVertexNormals();
  const grass=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1});
  for (let a=-1;a<5;a++) for (let b=-3;b<1;b++) {
    const patch=new THREE.InstancedMesh(blades,grass,1100);
    const matrix=new THREE.Matrix4();
    let index=0;
    for (let j=0;j<1100;j++) {
      const x=(a+random())*48, z=(b+random())*48;
      if (Math.abs(x-131)<5 && Math.abs(z+54)<2.4) continue;
      if (roadDistance(x,z)<2.4 || (Math.abs(x)<33 && z>-82 && z<10) ||
          (x>80 && homeAt(x,z,0.96)>=0)) continue;
      matrix.makeRotationY(j).setPosition(x,height(x,z)-0.03,z);
      patch.setMatrixAt(index,matrix);
      patch.setColorAt(index++,new THREE.Color().setHSL(0.18+0.06*random(),0.48,0.28+0.19*random()));
    }
    patch.count=index;
    patch.receiveShadow=true;
    parent.add(patch);
  }
  return height;
}
