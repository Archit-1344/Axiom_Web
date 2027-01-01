import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProgression,trees,regions} from '../src/progression.js';

test('discovery is unique, surplus XP carries over and stats use earned points',()=>{
  const p=createProgression();
  p.discover('Emberwatch');
  p.discover('Emberwatch');
  assert.equal(p.xp,15);
  p.gain(360);
  assert.deepEqual([p.level,p.xp,p.ap,p.sp],[3,10,6,6]);
  const initial=p.stats();
  for(const key of Object.keys(p.attributes))p.invest(key);
  const boosted=p.stats();
  for(const key of ['attack','hp','crit','speed','spirit','bolt','guard','stamina','defence','stagger'])
    assert.ok(boosted[key]>initial[key],key);
  assert.ok(boosted.cost<initial.cost && boosted.dodge<initial.dodge);
  p.invest('Strength');
  p.invest('Strength');
  assert.equal(p.attributes.Strength,3);
});

test('all three skill branches are reachable, require their own parent and reject duplicates',()=>{
  for(const tree of trees){
    const p=createProgression();
    for(const [id,,,parent] of tree)if(parent)assert.equal(p.learn(id),false);
    p.gain(4000);
    for(const [id] of tree){
      assert.ok(p.learn(id));
      const remaining=p.sp;
      assert.equal(p.learn(id),false);
      assert.equal(p.sp,remaining);
    }
  }
});

test('forge rewards are unique and star iron improves only the tempered blade',()=>{
  const p=createProgression();
  for(const [i,r] of regions.entries()){
    p.forge(i);
    assert.equal(p.weapon,r.weapon);
    p.forge(i);
    assert.equal(p.bag[p.weapon],1);
  }
  assert.equal(p.level,2);
  assert.equal(p.xp,0);
  const damage=p.stats().attack;
  p.add('ore',3);
  p.forge(2);
  assert.equal(p.stats().attack,damage+6);
  assert.equal(p.bag.ore,undefined);
  p.use('cleaver');
  assert.equal(p.stats().attack,30);
  p.use('cleaver');
  assert.equal(p.weapon,null);
  p.use('sabre');
  assert.equal(p.stats().attack,damage+6);
});

test('guard spends stamina and enables counters, shields absorb and dodges avoid damage',()=>{
  const p=createProgression();
  p.learn('heavy');
  p.learn('counter');
  assert.equal(p.incoming(20,true,100),10);
  assert.ok(p.stamina<100&&p.counter>0);
  p.shield=12;
  assert.equal(p.incoming(15,false,100),3);
  p.iframes=0.5;
  assert.equal(p.incoming(15,false,100),0);
  p.tick(2);
  assert.equal(p.counter,0);
  assert.equal(p.iframes,0);
  assert.equal(p.stamina,100);
  assert.equal(p.spend(110),false);
});

test('consumables respect resource caps and are never consumed at full health',()=>{
  const p=createProgression();
  const live={hp:100,maxHp:100,mp:20,maxMp:60,restore(h,m){this.hp+=h;this.mp+=m;}};
  p.use('tonic',live);
  assert.equal(p.bag.tonic,2);
  live.hp=25;
  p.use('tonic',live);
  p.use('tea',live);
  assert.deepEqual([live.hp,live.mp,p.bag.tonic,p.bag.tea],[65,55,1,undefined]);
});
