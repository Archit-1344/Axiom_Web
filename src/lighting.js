import {wetSurfaces} from './market.js';
import * as THREE from 'three';
import { createClimate } from './climate.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

const screenVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

// Integrate direct light along the visible part of each camera ray. The shadow
// comparison texture is the same one used by the opaque materials.
const scatterFragment = `
  varying vec2 vUv;
  uniform sampler2D depthMap;
  uniform sampler2DShadow sunDepth;
  uniform mat4 inverseProjection, cameraWorld, sunMatrix;
  uniform vec3 sunDirection;
  uniform float directLight;
  void main() {
    float depth = texture(depthMap, vUv).r;
    vec4 view = inverseProjection * vec4(vUv * 2. - 1., depth * 2. - 1., 1.);
    vec3 ray = mat3(cameraWorld) * (view.xyz / view.w);
    float distanceToSurface = min(length(ray), 48.);
    vec3 dir = normalize(ray);
    vec3 origin = (sunMatrix * cameraWorld[3]).xyz;
    vec3 stepVec = mat3(sunMatrix) * dir * (distanceToSurface / 16.);
    float jitter = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
    vec3 p = origin + stepVec * jitter;
    float light = 0.;
    for (int i = 0; i < 16; i++) {
      vec3 edge = min(p, 1. - p);
      float valid = smoothstep(0., .06, min(edge.x, min(edge.y, edge.z)));
      light += mix(.65, texture(sunDepth, p), valid);
      p += stepVec;
    }
    float phase = .16 + .85 * pow(max(0., dot(dir, sunDirection)), 4.);
    float amount = light / 16. * phase * (1. - exp(-distanceToSurface * .012));
    gl_FragColor = vec4(amount * directLight, distanceToSurface / 48., 0., 1.);
  }
`;

const gradeFragment = `
  varying vec2 vUv;
  uniform sampler2D beauty, scatter, depthMap;
  uniform mat4 inverseProjection, cameraWorld, previousVP;
  uniform float focusDistance;
  void main() {
    vec3 color = texture(beauty, vUv).rgb;
    vec4 view = inverseProjection * vec4(vUv * 2. - 1., texture(depthMap, vUv).r * 2. - 1., 1.);
    vec4 oldClip=previousVP*cameraWorld*vec4(view.xyz/view.w,1.);
    vec2 velocity=vUv-(oldClip.xy/max(.001,oldClip.w)*.5+.5);
    float speed=length(velocity);
    velocity*=speed>.12 ? 0. : min(.38,.009/max(speed,.0001));
    float radius=min(8.,float(textureSize(beauty,0).y)*.008)*smoothstep(focusDistance+3.,focusDistance+32.,-view.z/view.w);
    vec2 texel=1./vec2(textureSize(beauty,0));
    if(radius>.4 || speed>.001){
      float sum=1.;
      for(int i=0;i<16;i++){
        float u=(float(i)+.5)/16.;
        float angle=2.399963*float(i);
        vec2 uv=vUv+velocity*(u-.5)+texel*radius*sqrt(u)*vec2(cos(angle),sin(angle));
        vec3 sampleColor=texture(beauty,uv).rgb;
        float w=1.+min(3.,max(sampleColor.r,sampleColor.g))*radius*.12;
        color+=sampleColor*w;
        sum+=w;
      }
      color/=sum;
    }
    float distanceRatio = min(length(view.xyz / view.w) / 48., 1.);
    vec2 rays = texture(scatter, vUv).rg;
    // Suppress light leaking over foreground silhouettes during upsampling.
    float weight = 1. - smoothstep(.01, .09, abs(distanceRatio - rays.g));
    float haze = mix(.055 * distanceRatio, rays.r, weight);
    color += vec3(1., .76, .43) * haze;
    float luma = dot(color, vec3(.2126, .7152, .0722));
    color = mix(vec3(luma), color, 1.08);
    color *= mix(vec3(.92, 1., 1.1), vec3(1.06, 1., .94), smoothstep(.04, .75, luma));
    vec2 offset = vUv - .5;
    color *= 1. - .32 * dot(offset, offset);
    gl_FragColor = vec4(max(color, vec3(0.)), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createLighting(renderer, scene, camera) {
  const sun = new THREE.DirectionalLight(0xffe0b2, 3.1);
  const sunDirection = new THREE.Vector3(-0.85, 0.72, -0.62).normalize();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, bottom: -36, top: 36, near: 1, far: 150 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00018;
  const ambient=new THREE.HemisphereLight(0xcde4ff,0x655747,1.65);
  scene.add(sun,sun.target,ambient);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(350, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { horizon:{value:scene.fog.color},sunDirection:{value:sunDirection},
      cloud:{value:0},day:{value:1},elapsed:{value:0} },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 horizon, sunDirection;
      uniform float cloud, day, elapsed;
      float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
      float noise(vec2 p) {
        vec2 a=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
                   mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
      }
      void main() {
        vec3 ray = normalize(direction);
        float sun = max(dot(ray, sunDirection), 0.);
        vec3 high=mix(vec3(.004,.009,.038),vec3(.105,.285,.52),day);
        vec3 sky=mix(horizon,high,smoothstep(0.,.7,ray.y));
        vec2 plane=ray.xz/max(.055,ray.y);
        sky+=smoothstep(.998,1.,hash(floor(plane*96.)))*(1.-day)*smoothstep(.1,.32,ray.y);
        sky+=mix(vec3(.42,.57,.98),vec3(1.,.65,.32),day)
             *(.42*pow(sun,18.)+4.*smoothstep(.9996,.9999,sun));
        vec2 p=plane*1.9+vec2(elapsed*.015,0.);
        float field=.57*noise(p)+.28*noise(p*2.5)+.15*noise(p*6.);
        float density=smoothstep(.59-.53*cloud,.79-.36*cloud,field)*smoothstep(.01,.22,ray.y);
        sky=mix(sky,mix(vec3(.65,.7,.78),vec3(.18,.24,.31),cloud)*(.08+.92*day),density);
        gl_FragColor = vec4(sky, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder = -100;
  scene.add(sky);

  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const frame = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1)
  });
  const scatter = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const smoothed = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const antialias = new ShaderPass(FXAAShader);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.53, 0.38, 1.12);
  const uniforms = {
    previousVP:{value:new THREE.Matrix4()},focusDistance:{value:8},
    beauty: { value: smoothed.texture }, scatter: { value: scatter.texture },
    depthMap: { value: frame.depthTexture }, sunDepth: { value: null },
    inverseProjection: { value: camera.projectionMatrixInverse },
    cameraWorld: { value: camera.matrixWorld }, sunMatrix: { value: sun.shadow.matrix },
    sunDirection: { value: sunDirection }, directLight:{ value:1 }
  };
  const pass = fragmentShader => new FullScreenQuad(new THREE.ShaderMaterial({
    vertexShader: screenVertex, fragmentShader, uniforms, depthTest: false, depthWrite: false
  }));
  const shafts = pass(scatterFragment);
  const grade = pass(gradeFragment);

  function resize() {
    const width = window.innerWidth, height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio, 1.5, Math.sqrt(2800000 / (width * height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height);
    const pixels = renderer.getDrawingBufferSize(new THREE.Vector2());
    frame.setSize(pixels.x, pixels.y);
    smoothed.setSize(pixels.x, pixels.y);
    antialias.uniforms.resolution.value.set(1 / pixels.x, 1 / pixels.y);
    const halfWidth = Math.max(1, Math.ceil(pixels.x / 2));
    const halfHeight = Math.max(1, Math.ceil(pixels.y / 2));
    scatter.setSize(halfWidth, halfHeight);
    bloom.setSize(halfWidth, halfHeight);
  }
  resize();

  function render(focus) {
    wetSurfaces(frame,climate.wet,hdr,camera);
    uniforms.focusDistance.value=camera.position.distanceTo(focus);
    sky.position.copy(camera.position);
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(sunDirection, 75);
    if (!hdr) {
      renderer.render(scene, camera);
      return;
    }
    renderer.setRenderTarget(frame);
    renderer.render(scene, camera);
    uniforms.sunDepth.value = sun.shadow.map.depthTexture;
    renderer.setRenderTarget(scatter);
    shafts.render(renderer);
    bloom.render(renderer, null, frame);
    antialias.render(renderer, smoothed, frame);
    renderer.setRenderTarget(null);
    grade.render(renderer);
    uniforms.previousVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  }
  const climate=createClimate(scene,sun,ambient,sky,sunDirection,uniforms);
  return { render, resize, climate };
}
