import {arts,basics} from './magic.js';
export const regions=[
  {name:'Shenlong Peak',seal:'Dragon',color:'#74cfec',smith:'Bo Ren',weapon:'jian',text:'Cross the lantern bridge. Train under Ryujin and follow the trail of the collared imps.'},
  {name:'Emberwatch',seal:'Wolf',color:'#f3a568',smith:'Torra',weapon:'cleaver',text:'Join Max at the basalt ramparts. Learn why the watch bells rang before the attack.'},
  {name:'Tideglass',seal:'Heron',color:'#b5a3ef',smith:'Nori',weapon:'sabre',text:'Walk the tidal gardens. Trace the Church’s sealed cargo through the reed harbours.'}
];
export const items={
  jian:{name:'Cloudsteel jian',slot:'weapon',power:10,crit:3,detail:'Balanced blade · +10 attack, +3% critical'},
  cleaver:{name:'Cinder greatsword',slot:'weapon',power:15,heavy:true,detail:'Heavy blade · +15 attack, stronger with Strength, slower swing'},
  sabre:{name:'Tide sabre',slot:'weapon',power:8,crit:6,detail:'Curved blade · +8 attack, +6% critical, +5 spell damage'},
  coat:{name:'Quilted gambeson',slot:'armour',def:6,detail:'Stitched wool · 6 defence'},
  mail:{name:'Watch mail',slot:'armour',def:14,detail:'Riveted steel · 14 defence'},
  mantle:{name:'Reed mantle',slot:'armour',def:8,detail:'Lacquered reed · 8 defence, +25 spirit'},
  tonic:{name:'Redleaf tonic',hp:40,detail:'Restore 40 health'},
  tea:{name:'Moon tea',mp:35,detail:'Restore 35 spirit'},
  ore:{name:'Star iron',detail:'Bring three pieces to a dwarven smith to temper your equipped blade.'}
};
export const attributes={
  Strength:'Damage, heavy weapons and stagger',
  Vitality:'Health and physical resistance',
  Agility:'Speed, critical chance and dodge recovery',
  Spirit:'Spirit capacity, spells and shields',
  Endurance:'Stamina capacity, guard and movement efficiency'
};
export const schools=['Swordsmanship','Spirit Arts','Warding'];
// id, name, tier, prerequisite, action, effect
export const trees=[
  [
    ['quick','Quick Strike',1,'','F','Shorten basic attack recovery by 30%.'],
    ['heavy','Heavy Strike',1,'','1','Deal double damage and stagger for 32 stamina.'],
    ['ready','Combat Readiness',1,'','','Gain 3 attack.'],
    ['triple','Triple Slash',2,'quick','2','Three cuts for 30 stamina. Each deals 80% damage.'],
    ['counter','Counter Attack',2,'heavy','F','Strike within 1.5s of blocking to deal double damage.'],
    ['swift','Swift Dodge',2,'ready','Space','Roll farther and recover 25% faster.'],
    ['whirl','Whirlwind Slash',3,'triple','3','Spin through nearby foes for 40 stamina.'],
    ['precision','Precision Strike',3,'counter','','Critical hits inflict double damage.'],
    ['master','Blade Mastery',3,'swift','','Raise sword damage by 15%.'],
    ['fury','Dragon’s Fury',4,'whirl','4','Five sweeping flame cuts. Costs 55 stamina, 12s recovery.']
  ],[
    ['bolt','Spirit Bolt',1,'','R','Cast a ranged spirit projectile for 30 spirit. Also taught at the dojo.'],
    ['recovery','Spirit Recovery',1,'','','Double spirit regeneration.'],
    ['sense','Spiritual Awareness',1,'','V','Reveal nearby traces and quest sites for 10s. Costs 10 spirit.'],
    ['shield','Spirit Shield',2,'recovery','5','Absorb damage for 8s. Costs 25 spirit.'],
    ['dash','Spirit Dash',2,'bolt','6','Rush forward under a protective veil. Costs 20 spirit.'],
    ['echo','Echo Sight',2,'sense','','Extend awareness to 65 metres.'],
    ['storm','Storm Bolt',3,'dash','','Add 14 damage to Spirit Bolt.'],
    ['aegis','Mirror Ward',3,'shield','','Double shield absorption.'],
    ['spring','Wellspring',4,'aegis','','Gain 40 maximum spirit and 2 regeneration per second.']
  ],[
    ['brace','Iron Guard',1,'','Q','Reduce guarded damage by an additional 10%.'],
    ['heart','Hardy Heart',1,'','','Increase maximum health by 15.'],
    ['trail','Trail Runner',1,'','','Increase movement speed by 6%.'],
    ['calm','Steady Breath',2,'brace','','Halve stamina lost on a block.'],
    ['salve','Herbalist',2,'heart','','Double the healing of redleaf tonics.'],
    ['wind','Second Wind',2,'trail','','Recover 10 additional stamina per second.'],
    ['plate','Stone Skin',3,'calm','','Gain 8 defence.'],
    ['grace','Safe Landing',3,'wind','','Extend dodge invulnerability by 0.18s.'],
    ['last','Last Stand',4,'plate','','Once per rest, survive a lethal attack with 1 HP. Rest at a forge.']
  ]
];
export const skills=new Map(trees.flat().map(row=>[row[0],row]));
export function createProgression(notify=()=>{}) {
  const p={
    level:1,xp:0,ap:0,sp:2,known:new Set(),seen:new Set(),bag:{tonic:2,tea:1},
    weapon:null,armour:null,tempered:new Set(),attributes:Object.fromEntries(Object.keys(attributes).map(a=>[a,1])),
    stamina:100,ward:0,lastUsed:false,shield:0,sense:0,iframes:0,counter:0,roll:0,rush:0,fury:0,
    has(id){return this.known.has(id);},
    get needed(){return 150+(this.level-1)*65;},
    add(id,n=1){this.bag[id]=(this.bag[id]||0)+n;},
    gain(amount){
      this.xp+=amount;
      const before=this.level;
      while(this.xp>=this.needed) {
        this.xp-=this.needed;
        this.level++;
        this.ap+=3;
        this.sp+=2;
      }
      if(before!==this.level) notify('Level '+this.level+'   ·   +'+3*(this.level-before)+' attributes   ·   +'+2*(this.level-before)+' skills',true);
    },
    discover(name){
      if(!name || this.seen.has(name)) return;
      this.seen.add(name);
      this.gain(15);
      notify(name+'   ·   +15 XP');
    },
    invest(name){
      if(this.ap>0 && Object.hasOwn(attributes,name)){ this.attributes[name]++; this.ap--; }
    },
    study(id){
      const available=[...basics,...(arts[this.weapon]??[]).slice(1)];
      if(!this.sp || this.has(id) || !available.some(row=>row[0]===id))return false;
      this.known.add(id);
      this.sp--;
      return true;
    },
    learn(id){
      const skill=skills.get(id);
      if(!skill||this.has(id)||!this.sp||(skill[3]&&!this.has(skill[3]))) return false;
      this.sp--;
      this.known.add(id);
      return true;
    },
    use(id,live){
      const item=items[id];
      if(!item||!this.bag[id]) return;
      if(item.slot) this[item.slot]=this[item.slot]===id?null:id;
      else if((item.hp && live.hp<live.maxHp)||(item.mp && live.mp<live.maxMp)){
        live.restore((item.hp||0)*(this.has('salve')?2:1),item.mp||0);
        if(!--this.bag[id]) delete this.bag[id];
      }
    },
    forge(id){
      const blade=regions[id].weapon;
      const first=!this.bag[blade];
      if(first){
        this.add(blade);
        if(!this.armour){this.bag.coat=1;this.armour='coat';}
        this.weapon=blade;
        this.gain(50);
      } else if(!this.weapon) this.weapon=blade;
      this.lastUsed=false;
      this.stamina=this.stats().stamina;
      if(!first && this.bag.ore>=3 && !this.tempered.has(this.weapon)){
        this.bag.ore-=3;
        if(!this.bag.ore) delete this.bag.ore;
        this.tempered.add(this.weapon);
        return 'I worked the star iron into your '+items[this.weapon].name+'. It will strike harder now.  +6 attack';
      }
      return first?'Take this '+items[blade].name+'. It’s fitted to your reach. Bring me three star iron and I’ll temper it.  +50 XP':
        'Warm yourself by the fire. Bring three star iron to temper your equipped sword.';
    },
    stats(training={offence:1,magic:1,defence:1}){
      const {Strength:s,Vitality:v,Agility:a,Spirit:m,Endurance:e}=this.attributes;
      const w=items[this.weapon],arm=items[this.armour], has=id=>this.has(id);
      const attack=15+(w?.power||0)+(s-1)*(w?.heavy?4:2)+(training.offence-1)*5+3*has('ready')+6*this.tempered.has(this.weapon);
      return {
        attack:Math.round(attack*(has('master')&&w?1.15:1)),hp:100+(v-1)*12+15*has('heart'),
        defence:(v-1)*2+(arm?.def||0)+8*has('plate'),speed:8*(1+0.018*(a-1)+0.06*has('trail')),
        crit:Math.min(75,5+(w?.crit||0)+(a-1)*1.6),stagger:0.1+0.045*(s-1),
        guard:Math.min(0.9,0.5+(training.defence-1)*0.1+0.1*has('brace')+0.009*(e-1)),
        stamina:100+10*(e-1),cost:1/(1+0.055*(e-1)),dodge:(has('swift')?0.75:1)/(1+0.05*(a-1)),
        spirit:60+12*(m-1)+(training.magic-1)*20+25*(this.armour==='mantle')+40*has('spring'),
        bolt:20+(training.magic-1)*6+4*(m-1)+5*(this.weapon==='sabre')+14*has('storm'),
        absorb:(30+5*m)*(has('aegis')?2:1),regen:4+4*has('recovery')+2*has('spring')
      };
    },
    spend(cost){
      const needed=cost*this.stats().cost;
      if(this.stamina<needed) return false;
      this.stamina-=needed;
      this.rest=0.8;
      return true;
    },
    tick(dt){
      for(const key of ['ward','sense','iframes','counter','roll','rush','fury','rest']) this[key]=Math.max(0,(this[key]||0)-dt);
      if(!this.ward) this.shield=0;
      if(!this.rest) this.stamina=Math.min(this.stats().stamina,this.stamina+dt*(18+10*this.has('wind')));
    },
    incoming(raw,guarding,hp,training){
      if(this.iframes>0) return 0;
      const stats=this.stats(training);
      const block=guarding && this.spend(this.has('calm')?6:12);
      if(block && this.has('counter')) this.counter=1.5;
      const hit=Math.max(1,Math.round(raw*(block?1-stats.guard:1)*100/(100+stats.defence*2)));
      const absorbed=Math.min(hit,this.shield);
      this.shield-=absorbed;
      if(hit-absorbed>=hp && this.has('last') && !this.lastUsed){this.lastUsed=true;return Math.max(0,hp-1);}
      return hit-absorbed;
    }
  };
  return p;
}
