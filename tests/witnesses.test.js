import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createStory,stories,witnessLines} from '../src/witnesses.js';
import {items,regions} from '../src/progression.js';
import {buildDistrict} from '../src/districts.js';
import {createSoilMaps} from '../src/surfaces.js';
import {reflect,wetSurfaces,releaseReflections} from '../src/market.js';

test('each seal offers two reversible plans and one reward per run',()=>{
  assert.equal(stories.length,regions.length);
  for(const id of regions.keys()) for(const first of [true,false]) for(const choice of [0,1]){
    const s=createStory(id,first);
    const prizes=[];
    const player={add:(...args)=>prizes.push(args),gain:xp=>prizes.push(xp)};
    assert.equal(s.goal.x,s.x);
    assert.equal(s.resolve(choice,player),false);
    s.tracking=false;
    assert.equal(s.goal,null);
    s.choose(1-choice);
    s.choose(choice);
    assert.equal(s.goal.x,s.path.x);
    assert.equal(s.resolve(1-choice,player),false);
    assert.equal(s.resolve(choice,player),true);
    s.choose(1-choice);
    assert.equal(s.choice,choice);
    assert.equal(s.resolve(choice,player),false);
    assert.equal(s.goal,null);
    assert.ok(items[s.path.item]);
    assert.deepEqual(prizes,[[s.path.item,first?3:2],90]);
  }
});

test('Ryujin acknowledges late discoveries without repeating earlier evidence',()=>{
  for(let mask=0;mask<8;mask++){
    const evidence=regions.map((_,id)=>{
      const s=createStory(id,false);
      s.choose((mask>>id)&1);
      s.resolve(s.choice,{add(){},gain(){}});
      return s;
    });
    const all=witnessLines(evidence);
    assert.deepEqual(all.slice(0,3),evidence.map(s=>s.path.reply));
    assert.equal(all.length,4);
    evidence[0].reported=true;
    assert.deepEqual(witnessLines(evidence.slice(0,2)),[all[1]]);
    evidence[1].reported=true;
    assert.deepEqual(witnessLines(evidence),all.slice(2));
    evidence[2].reported=true;
    assert.deepEqual(witnessLines(evidence),[]);
  }
});

test('each district has two approachable sites with independent lighting and batched props',()=>{
  for(const id of regions.keys()){
    const root=new THREE.Group(),boxes=[];
    const s=createStory(id,true);
    const light=buildDistrict(root,id,s,(...box)=>boxes.push(box));
    const sites=s.paths.map(p=>root.getObjectByName(p.site));
    for(const [index,p] of s.paths.entries()){
      assert.ok(sites[index]);
      assert.ok(!boxes.some(([x,z,w,d])=>Math.abs(p.x-x)<w/2+0.55 && Math.abs(p.z+2.3-z)<d/2+0.55));
      assert.ok(sites[index].children.some(m=>m.isInstancedMesh && m.count>=99));
      sites[index].traverse(m=>{
        if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite));
      });
    }
    const active=()=>sites.map(site=>{
      let lit=false;
      site.traverseVisible(m=>{if(m.isPointLight)lit=true;});
      return lit;
    });
    assert.deepEqual(active(),[false,false]);
    light(1);
    assert.deepEqual(active(),[false,true]);
    root.visible=false;
  }
});

test('regional maps share GPU resources per finish and differ across finishes',()=>{
  const maps=['basalt','salt','celadon'].map(pattern=>{
    const m=createSoilMaps(pattern);
    assert.equal(m,createSoilMaps(pattern));
    for(const t of Object.values(m))assert.ok(t.isDataTexture && t.image.data.length>0);
    return m;
  });
  for(const key of ['map','normalMap','roughnessMap']){
    assert.notDeepEqual(maps[0][key].image.data,maps[1][key].image.data);
    assert.notDeepEqual(maps[1][key].image.data,maps[2][key].image.data);
  }
});

test('reflections respect rain, camera direction, region visibility and HDR availability',()=>{
  const camera=new THREE.PerspectiveCamera(60,1,0.1,150);
  camera.position.set(0,3,6);
  camera.lookAt(0,0,0);
  const root=new THREE.Group();
  const street=reflect(root,5,5,0,0);
  const sea=reflect(root,5,5,-1,-6,true);
  function visible(wet,hdr=true){
    wetSurfaces({},wet,hdr,camera);
    return [street.visible,sea.visible];
  }
  assert.deepEqual(visible(false),[false,true]);
  assert.deepEqual(visible(true),[true,true]);
  assert.deepEqual(visible(true,false),[false,false]);
  root.visible=false;
  assert.deepEqual(visible(true),[false,false]);
  root.visible=true;
  camera.lookAt(0,3,10);
  assert.deepEqual(visible(true),[false,false]);
  releaseReflections(root);
});

test('rain and sea share a single reflection render per frame and release targets on departure',()=>{
  const root=new THREE.Group();
  const camera=new THREE.PerspectiveCamera(60,1,0.1,150);
  camera.position.set(0,4,6);
  camera.lookAt(0,0,0);
  const mirrors=[reflect(root,5,5,0,0),reflect(root,5,5,-1,-6,true)];
  let target={},draws=0,released=0;
  const renderer={
    xr:{enabled:false},shadowMap:{autoUpdate:true},
    state:{buffers:{depth:{setMask(){}}}},
    getRenderTarget:()=>target,setRenderTarget:t=>{target=t;},
    render(){draws++;}
  };
  for(const m of mirrors)m.getRenderTarget().addEventListener('dispose',()=>released++);
  for(let frame=1;frame<=2;frame++){
    wetSurfaces(target,true,true,camera);
    for(const m of mirrors)m.onBeforeRender(renderer,root,camera);
    assert.equal(draws,frame);
    assert.equal(mirrors.filter(m=>m.material.uniforms.amount.value>0).length,frame);
  }
  releaseReflections(root);
  assert.equal(released,2);
  assert.equal(root.children.length,0);
});
