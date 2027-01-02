import {arts,basics} from './magic.js';
import {stories} from './witnesses.js';
import {createPortrait} from './portrait.js';
import {regions,trees,schools,attributes,items} from './progression.js';
import './folio.css';

const paths=[
 'M16 3l8 10-8 16-8-16z M8 13h16M16 3v26M3 16h26',
 'M8 23l13-16 7-3-2 7-16 14M5 17l10 10M4 28l6-6M7 5l7 8M25 26l-6-7',
 'M16 2Q8 14 8 19a8 8 0 0 0 16 0Q24 12 16 2ZM16 15q-8 12 0 12t0-12M4 6l3 4m21-4-3 4',
 'M16 3L5 8v9q2 8 11 12 9-4 11-12V8zM16 4v24M6 13h20',
 'M4 11h24v16H4zM9 11V6h14v5M4 16l12 5 12-5M15 18h2v5h-2z',
 'M16 2l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM6 6l5 5m15-5-5 5M6 26l5-5m15 5-5-5',
 'M6 8l9 2L26 2l-4 10 7 2-6 6-8-2q-7 0-5 6t14 0q-8 9-16 4T6 15l4-1zM15 13l3 1M7 16l-4 4M24 17l6 5',
 'M4 3l8 7 4-2 4 2 8-7-2 13 3 2-8 4-5 8-5-8-8-4 3-2zM9 15l4 2m10-2-4 2M13 22h6l-3 3z',
 'M3 14l10-5 4 1 3 4-3 5 12-8-4 11-9 2-9-3 6-6 1-3-11 2M16 24l-5 6m10-7 2 6M16 6l8-4',
 'M5 27L26 6M4 21L20 5M11 28L28 11',
 'M17 3L6 18h9l-2 11 13-17h-9z',
 'M2 16Q16 1 30 16Q16 31 2 16ZM21 16a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
 'M3 17Q5 12 14 13T27 8Q30 3 24 4M4 20Q8 17 17 19T26 24Q26 29 20 27M9 9l8-2',
 'M3 12a15 11 0 0 1 26 8M29 20l-1-7m1 7-7 1M29 23Q14 34 5 22l-2-6m0 0 6 3M3 16l-1 8',
 'M16 28C-9 12 9-2 16 10c7-12 25 2 0 18zM6 17h6l2-4 3 8 2-4h7'
];
const symbols=[[1,8,0,8,12,11,12,10,1,6],[9,12,10,3,11,5,9,3,2],[3,13,11,12,2,11,3,5,13]];
const glyph=i=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
const gear=id=>items[id]?.name??'Unequipped';
const tabs=['Character','Skills','Inventory','Roads','Magic'];
export function createFolio(p,read,apply,travel){
  const menu=document.createElement('section');
  menu.id='folio';
  menu.hidden=true;
  menu.setAttribute('role','dialog');
  menu.setAttribute('aria-label','Character and travel');
  const opener=document.createElement('button');
  opener.id='folioOpen';
  opener.textContent='K   ·   Character';
  opener.hidden=true;
  const notice=document.createElement('div');
  notice.id='reward';
  notice.setAttribute('role','status');
  document.getElementById('game').append(menu,opener,notice);
  let tab=0, school=0, choosing=false, confirm=null,selected=null,timeout;
  function notify(text,level=false){
    if(!level && notice.classList.contains('level') && notice.textContent) return;
    clearTimeout(timeout);
    notice.className=level?'level':'';
    notice.textContent=text;
    notice.getAnimations().forEach(a=>a.cancel());
    notice.animate([{opacity:0,transform:'translate(-50%,15px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:360});
    timeout=setTimeout(()=>notice.textContent='',3000);
  }
  const button=(label,action,value='',disabled=false,cls='')=>'<button class="'+cls+'" data-do="'+action+'" data-value="'+value+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  function profile(s){
    const a=s.stats;
    const meter=(name,val,total,color)=>'<div class="meter"><span>'+name+'</span><b>'+Math.ceil(val)+' / '+total+'</b><i style="--fill:'+Math.min(100,val*100/total)+'%;--ink:'+color+'"></i></div>';
    return '<div class="spread profile"><div class="identity"><div><small>LEVEL '+p.level+' &nbsp; / &nbsp; '+s.region+'</small><h2>Cael</h2></div></div><div>'+
      meter('Experience',p.xp,p.needed,'#ebc37a')+meter('Health',s.hp,a.hp,'#e0846f')+meter('Stamina',p.stamina,a.stamina,'#aad290')+
      meter('Spirit',s.mp,a.spirit,'#6fd2e7')+meter('Corruption',s.corruption,100,'#bb8ce9')+
      '<div class="numbers">'+[['Attack',a.attack],['Defence',a.defence],['Critical',a.crit.toFixed(1)+'%'],['Speed',a.speed.toFixed(1)],['Bolt',a.bolt],['Guard',Math.round(a.guard*100)+'%']].map(([k,v])=>'<span>'+k+'<strong>'+v+'</strong></span>').join('')+'</div></div>'+
      '<div><h3>Attributes <em>'+p.ap+' points</em></h3>'+Object.entries(attributes).map(([name,info])=>'<div class="attr"><div>'+name+'<small>'+info+'</small></div><b>'+p.attributes[name]+'</b>'+button('+','point',name,!p.ap)+'</div>').join('')+
      '<h3>Equipment</h3><p>'+gear(p.weapon)+(p.tempered.has(p.weapon)?' +6':'')+' &nbsp; / &nbsp; '+gear(p.armour)+'</p></div></div>';
  }
  function skills(){
    const branch=trees[school];
    const [id,name,tier,prev,key,desc]=branch.find(r=>r[0]===selected)??branch[0];
    const learned=p.has(id), parent=branch.find(r=>r[0]===prev);
    const locked=prev&&!p.has(prev);
    return '<div class="school" style="--ink:'+regions[school].color+'"><div class="branches">'+schools.map((n,i)=>button(n,'branch',i,false,i===school?'on':'')).join('')+'</div>'+
      '<div class="spread tree"><div class="nodes">'+branch.map(([k,n,t,req],i)=>{
        let origin=branch[i];
        while(origin[3])origin=branch.find(row=>row[0]===origin[3]);
        const col=branch.indexOf(origin)+1;
        const state=p.has(k)?'known':req&&!p.has(req)?'locked':'ready';
        return '<div style="grid-area:'+t+'/'+col+'" class="node '+state+(req?' linked':'')+(t===4?' ultimate':'')+'">'+button(glyph(symbols[school][i])+'<span>'+n+'</span>','skill',k,false,k===id?'focus':'')+'</div>';
      }).join('')+'</div><div class="lore">'+glyph(school+1)+'<small>TIER '+tier+' &nbsp; / &nbsp; '+(key?'KEY '+key:'PASSIVE')+'</small><h2>'+name+'</h2><p>'+desc+'</p>'+
      (parent?'<small>Requires '+parent[1]+'</small>':'')+
      button(learned?'Learned ✓':locked?'Locked':'Learn · 1 point','learn',id,learned||locked||!p.sp,'gold')+
      '<p>'+p.sp+' skill points available</p></div></div></div>';
  }
  function spellbook(){
    function list(rows){
      return rows.map(([id,name,key,cost,cd,description])=>{
        const innate=key==='B';
        const known=innate||p.has(id);
        const label=innate?'Weapon art':known?'Learned':'Learn · 1 point';
        return '<article><div><h3><kbd>'+key+'</kbd> '+name+'</h3><small>'+cost+' spirit · '+cd+'s recovery</small>'+
          '<p>'+description+'</p></div>'+button(label,'study',id,known||!p.sp,'gold')+'</article>';
      }).join('');
    }
    const title=p.weapon?gear(p.weapon):'Equip a village sword to study its magic';
    return '<div class="spellbook"><h2>'+title+'</h2><p>'+p.sp+' skill points · Village magic follows your equipped sword.</p>'+
      list(arts[p.weapon]??[])+'<h2>Common spells</h2>'+list(basics)+'</div>';
  }
  function inventory(s){
    return '<h3>Field pack <em>'+Object.keys(p.bag).length+' items</em></h3><div class="pack">'+Object.entries(p.bag).map(([id,n])=>{
      const item=items[id],on=p[item.slot]===id;
      const disabled=item.hp?s.hp>=s.maxHp:item.mp?s.mp>=s.maxMp:false;
      return '<article class="'+(on?'worn':'')+'">'+glyph(item.slot==='weapon'?1:item.slot?3:item.mp?2:4)+'<div><b>'+item.name+(p.tempered.has(id)?' +6':'')+'</b> × '+n+
        '<small>'+item.detail+'</small></div>'+(id==='ore'?'':button(item.slot?on?'Remove':'Equip':'Use','item',id,disabled))+'</article>';
    }).join('')+'</div><p>F to strike · Q to guard · Space to dodge. Visit a dwarf to rest or temper a weapon.</p>';
  }
  let decision=null;
  function decide(story){
    decision=story;
    portrait?.stop();
    menu.hidden=false;
    const options=story.paths.map((path,index)=>
      '<article><small>'+path.site+'</small><h3>'+path.name+'</h3><p>'+path.detail+'</p><strong>'+
      '90 XP · '+story.count+' × '+items[path.item].name+'</strong>'+button('Follow this lead','choose',index,false,'gold')+'</article>'
    ).join('');
    menu.innerHTML='<section class="page"><header><small>'+story.keeper+'</small>'+
      button('Decide later · Esc','close')+'</header><section class="paper decision"><h2>'+story.title+
      '</h2><p>'+story.question+'</p><div class="choices">'+options+
      '</div><p>You can change your plan here until you act at one of the sites.</p></section></section>';
    menu.querySelector('[data-do=choose]').focus();
  }
  function roads(s){
    if(!choosing && s.blockTravel) return '<div class="lore">'+glyph(5)+'<h2>Roads closed</h2><p>'+s.blockTravel+'</p></div>';
    const cards=regions.map((v,i)=>{
      const here=!choosing&&i===s.current;
      const local=s.visits[i];
      const story=stories[i];
      const status=choosing?story.place:local?.done?'✓ '+local.path.name:local?.path?.site??story.place;
      const action=here?'Here':confirm===i?'Confirm journey':choosing?'Choose seal':'Travel';
      return '<article style="--ink:'+v.color+'" class="'+(confirm===i?'selected':'')+'">'+
        glyph(i+6)+'<small>'+v.seal+' · '+status+'</small><h2>'+v.name+'</h2><p>'+v.text+'</p>'+
        '<div class="lead"><b>'+story.title+'</b><p>'+(local?.done?local.path.evidence:
          story.paths.map(path=>path.name).join(' or '))+'</p></div>'+
        '<small>'+v.smith+' · '+items[v.weapon].name+'</small><p>'+items[v.weapon].detail+'</p>'+
        button(action,'road',i,here,'gold')+'</article>';
    });
    const hint=choosing?'Max goes to Emberwatch. Your first village gives one extra supply for its local story. Other roads open after your fitting.':
      'Your first seal · '+regions[s.firstSeal].name+'. Press G to switch objectives. Follow the main story at Shenlong Peak.';
    return '<p class="roadHint">'+hint+'</p><div class="roads">'+cards.join('')+'</div>';
  }
  let portrait;
  function render(){
    portrait?.stop();
    const s=read();
    menu.innerHTML='<section class="page"><header><small>AXIOM &nbsp; / &nbsp; '+(choosing?'THE SELECTION':'FIELD JOURNAL')+'</small>'+
      (choosing?'<h2>Choose your village</h2>':'<nav>'+tabs.map((n,i)=>button(n,'tab',i,false,i===tab?'on':'')).join('')+'</nav>'+button('Close ×','close'))+
      '</header><section class="paper">'+[profile,skills,inventory,roads,spellbook][tab](s)+'</section></section>';
    if(tab===0){
      portrait ??= createPortrait(p);
      portrait.mount(menu.querySelector('.identity'));
    }
  }
  function close(){decision=null;portrait?.stop();menu.hidden=true;choosing=false;confirm=null;opener.blur();}
  function open(index=0,ceremony=false){
    if(!ceremony&&!read().allowed) return;
    choosing=ceremony;
    confirm=null;
    tab=index;
    menu.hidden=false;
    render();
    if(choosing)menu.querySelector('[data-do=road]').focus({preventScroll:true});
  }
  menu.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const {do:action,value}=b.dataset;
    if(action==='close') return close();
    if(action==='choose' && decision){
      decision.choose(Number(value));
      notify(decision.path.name+' · '+decision.path.site);
      close();
      return;
    }
    if(action==='tab'){tab=+value;confirm=null;}
    if(action==='branch'){school=+value;selected=null;}
    if(action==='skill') selected=value;
    if(action==='point') p.invest(value);
    if(action==='study')p.study(value);
    if(action==='learn') p.learn(value);
    if(action==='item') p.use(value,read());
    if(action==='road'){
      if(confirm===+value){
        const ceremony=choosing;
        close();
        travel(+value,ceremony);
        return;
      }
      confirm=+value;
    }
    apply();
    const scroll=menu.querySelector('.paper').scrollTop;
    render();
    if(action==='road')menu.querySelectorAll('[data-do=road]')[confirm].focus({preventScroll:true});
    menu.querySelector('.paper').scrollTop=action==='tab'?0:scroll;
  };
  opener.onclick=()=>open();
  return {open,notify,decide,opener,get active(){return !menu.hidden;},key(code){
    if(decision){
      if(code==='Escape')close();
      return;
    }
    if(choosing)return;
    if(code==='Escape'||code==='KeyK')close();
    else if(code==='KeyI')open(2);
  }};
}
