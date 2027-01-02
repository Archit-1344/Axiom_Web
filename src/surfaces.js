import * as THREE from 'three';

function texture(data, size, color = false) {
  const map = new THREE.DataTexture(data, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

// Periodic value noise keeps the height field and its derivatives continuous at tile seams.
function noiseLayer(size, cells, random) {
  const grid = Float32Array.from({ length: cells * cells }, random);
  const at = (x, y) => grid[(y % cells) * cells + x % cells];
  return (x, y) => {
    const u = x * cells / size, v = y * cells / size;
    const i = Math.floor(u), j = Math.floor(v);
    const dx = THREE.MathUtils.smoothstep(u - i, 0, 1);
    const dy = THREE.MathUtils.smoothstep(v - j, 0, 1);
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(at(i, j), at(i + 1, j), dx),
      THREE.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), dx), dy
    );
  };
}

// Treat these maps as immutable. Clone individual textures before changing UV transforms.
const surfaces=new Map();
export function createSoilMaps(pattern = 'soil') {
  if(surfaces.has(pattern))return surfaces.get(pattern);
  const size = 256;
  let seed = 415;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const layers = [4, 12, 32, 80].map(cells => noiseLayer(size, cells, random));
  const height = new Float32Array(size * size);
  const albedo = new Uint8Array(height.length * 4);
  const normal = new Uint8Array(albedo.length);
  const roughness = new Uint8Array(albedo.length);
  for (let i = 0; i < height.length; i++) {
    const x = i % size, y = Math.floor(i / size);
    const grain = random();
    let h = layers[0](x, y) * 0.26 + layers[1](x, y) * 0.21
      + layers[2](x, y) * 0.2 + layers[3](x, y) * 0.24 + grain * 0.09;
    if(pattern==='forged'){
      const fold = Math.sin(x*Math.PI/8 + layers[0](x,y)*6 + layers[1](x,y)*2);
      h = 0.62 + 0.12*fold + 0.04*Math.sin(fold*8) + grain*0.055;
    }else if(pattern==='basalt'){
      const pits=grain<0.08?0.16:0;
      const seam=Math.abs(layers[1](x,y)-0.49);
      h=0.17+h*0.75-pits-0.19*Math.exp(-seam*76);
    }else if(pattern==='salt'){
      const crystal=Math.abs(layers[2](x,y)-0.54);
      h=h*0.56+0.24+0.15*Math.exp(-crystal*46)+0.04*Math.cos(y*Math.PI/8);
    }else if(pattern==='celadon'){
      const crack=Math.abs(layers[1](x,y)-0.5);
      h=0.52+h*0.2-0.19*Math.exp(-crack*116);
    }else if (pattern === 'cedar') {
      const fibre = Math.sin(y * Math.PI / 4 + layers[0](x, y) * 13 + h * 2);
      h = h * 0.75 + 0.16 + 0.09 * fibre;
    } else if (pattern === 'tile') {
      const ridge = Math.cos(x * Math.PI / 32);
      h = h * 0.36 + 0.22 + 0.24 * ridge ** 8 + (y % 64) / 360;
    } else if (pattern === 'ashlar') {
      const row = Math.floor(y / 32);
      const u = (x + (row % 2) * 32) % 64, v = y % 32;
      const bevel = THREE.MathUtils.smoothstep(Math.min(u, 64-u, v, 32-v) + grain * 0.9, 0.5, 3.5);
      h = 0.09 + h * 0.41 + bevel * (0.27 + 0.12 * Math.sin(row * 22 + Math.floor((x + (row % 2) * 32) / 64) % 4));
    } else if (pattern === 'thatch') {
      h = h * 0.52 + 0.18 + 0.15 * Math.sin(x * Math.PI / 2 + layers[1](x,y) * 4) + (y % 64) / 320;
    } else if (pattern === 'stone') {
      const vein = Math.abs(layers[1](x, y) - 0.48);
      h = h * 0.75 + 0.14 - 0.17 * Math.exp(-vein * 45);
    }
    h=THREE.MathUtils.clamp(h,0,1);
    height[i] = h;
    const tone = Math.min(255, 121 + h * 174 + grain * 27);
    albedo.set([tone, tone, tone, 255], i * 4);
    roughness.set([255, 254 - 68 * h, 255, 255], i * 4);
  }
  const sample = (x, y) => height[((y + size) % size) * size + (x + size) % size];
  const n = new THREE.Vector3();
  for (let i = 0; i < height.length; i++) {
    const x = i % size, y = Math.floor(i / size);
    n.set(sample(x - 1, y) - sample(x + 1, y), sample(x, y - 1) - sample(x, y + 1), 0.55).normalize();
    normal.set([128 + n.x * 127, 128 + n.y * 127, 128 + n.z * 127, 255], i * 4);
  }
  const maps={
    map: texture(albedo, size, true),
    normalMap: texture(normal, size),
    roughnessMap: texture(roughness, size)
  };
  surfaces.set(pattern,maps);
  return maps;
}

// Rice paper, bamboo ribs and a brighter centre, shared by the village and shrine lamps.
function lanternMaps() {
  const size = 128;
  const paper = new Uint8Array(size * size * 4);
  const emission = new Uint8Array(paper.length);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size - 0.5, v = (y + 0.5) / size - 0.5;
      const frame = Math.abs(u) > 0.45 || Math.abs(v) > 0.41;
      const rib = y % 16 < 2;
      const shade = frame ? 31 : rib ? 147 : 245;
      const glow = frame ? 0 : shade * (1 - 1.7 * (u * u + v * v));
      const index = (y * size + x) * 4;
      paper.set([shade, shade, shade, 255], index);
      emission.set([glow, glow, glow, 255], index);
    }
  }
  return { map: texture(paper, size, true), emissiveMap: texture(emission, size, true) };
}

export const lampMaps = lanternMaps();
