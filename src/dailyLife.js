import { homes } from './willowmere.js';

// A half-metre clearance grid follows the same walls, fence gaps, and furniture
// as the player. Recompute routes only when the household's destination changes.
export function villageRoutes(colliders,origin) {
  const width=274, depth=356, size=width*depth;
  const blocked=new Uint8Array(size);
  const col=x=>Math.round((x-72)*2), row=z=>Math.round((z+138)*2);
  for (const b of colliders) {
    const left=Math.max(0,col(b.minX-0.37)), right=Math.min(width-1,col(b.maxX+0.37));
    if (right<left) continue;
    const top=Math.max(0,row(b.minZ-origin-0.37)), bottom=Math.min(depth-1,row(b.maxZ-origin+0.37));
    for (let j=top;j<=bottom;j++) blocked.fill(1,j*width+left,j*width+right+1);
  }
  const previous=new Int32Array(size), queue=new Int32Array(size);
  const index=(x,z)=>row(z)*width+col(x);
  return (x,z,tx,tz)=>{
    const start=index(x,z), goal=index(tx,tz);
    if (blocked[goal]) return [];
    previous.fill(-1);
    previous[start]=start;
    queue[0]=start;
    let count=1;
    for (let j=0;j<count && previous[goal]===-1;j++) {
      const current=queue[j], u=current%width;
      for (const offset of [1,-1,width,-width]) {
        const next=current+offset;
        if (next<0 || next>=size || blocked[next] || previous[next]!==-1) continue;
        if ((offset===1 && u===width-1) || (offset===-1 && u===0)) continue;
        previous[next]=current;
        queue[count++]=next;
      }
    }
    if (previous[goal]===-1) return [];
    const path=[];
    let direction=0;
    for (let at=goal;at!==start;at=previous[at]) {
      if (direction!==at-previous[at]) path.push([72+(at%width)/2,Math.floor(at/width)/2-138]);
      direction=at-previous[at];
    }
    return path;
  };
}

export const homeNumbers=[1,17,10,14,20,2,0];
const meetingSpots=[[108,-52],[116,-49],[112,-55],[109,-45],[119,-48],[116,-46],[101,-49]];
export function schedule(route,hour,storm) {
  const {id,x,z}=route;
  if (hour<6 || hour>=20 || storm) return homes[homeNumbers[id]].slice(0,2);
  if (hour<7 || (hour>=12 && hour<14) || hour>=18) return meetingSpots[id];
  return [x,z];
}

export function travelTo(actor,route,goal,dt,plan) {
  const [tx,tz]=goal, p=actor.position;
  if (route.tx!==tx || route.tz!==tz) {
    route.path=plan(p.x,p.z,tx,tz);
    route.tx=tx;
    route.tz=tz;
  }
  if (!route.path.length) return 0;
  const [x,z]=route.path.at(-1);
  const dx=x-p.x, dz=z-p.z, distance=Math.hypot(dx,dz);
  const step=Math.min(distance,dt*1.83);
  if (distance>0) {
    actor.rotation.y=Math.atan2(dx,dz);
    p.x+=dx*step/distance;
    p.z+=dz*step/distance;
  }
  if (distance<=step) route.path.pop();
  return step;
}

// Completing a thread adds evidence to the journal carried up to Shenlong.
export function createErrands() {
  const quests=[
    {title:'Two fewer loaves', evidence:'The Church cut the breakfast order by two before the seals chose you and Max.',
      stages:[
        ['Perrin · Miller','Meet Perrin by the windmill.','Check the kitchen order in the north end of the dining wing. Who knew how many children were leaving?'],
        ['KITCHEN ORDER','Check the church kitchen order.','The signature belongs to the registrar. Compare it to the selection register in the west aisle.'],
        ['SELECTION REGISTER','Compare the selection register.','The same hand signed both pages. Bring the dates to Perrin.'],
        ['Perrin · Miller','Report to Perrin.','I’ll keep the original safe. Take this copy to the Peak.']
      ]},
    {title:'The third clasp', evidence:'A clasp made for the seals also fits the iron collars sent to the Peak.',
      stages:[
        ['Idris · Smith','Find Idris at the smithy.','A pattern vanished from my workbench. Check my cottage west of the forge, on the writing table.'],
        ['SMITH’S PATTERN','Inspect the smith’s cottage.','The drawing shows a hinged collar stamped with AXIOM’s crest. Look for its impression at the sacristy desk.'],
        ['SACRISTY DESK','Search the west sacristy.','The notches match the drawing. Bring this wax rubbing to Idris.'],
        ['Idris · Smith','Show Idris the rubbing.','These are collar fittings. Why did the Church order them with the seals?']
      ]},
    {title:'Wool on the rope', evidence:'A stray lamb brought back a torn freight tag marked “Shenlong • release at dusk”.',
      stages:[
        ['Oren · Shepherd','Speak to Oren at the sheepfold.','Follow the little tracks to the well. See what caught on the rope.'],
        ['WELL RIM','Examine the village well.','There’s a freight tag tangled in the wool. Ask the baker whose cart the lamb followed.'],
        ['Mara · Baker','Ask Mara about the cart.','A Church wagon passed me at dawn. Its covered cages shook all the way up the pass. Show Oren the tag.'],
        ['Oren · Shepherd','Return to Oren.','“Shenlong. Release at dusk.” That’s no livestock order. I’ll fetch the lamb. You keep the tag.']
      ]}
  ];
  for (const quest of quests) quest.index=0;
  function offer(name) {
    const quest=quests.find(q=>q.stages[q.index]?.[0]===name);
    if (!quest) return null;
    const last=quest.index===quest.stages.length-1;
    return { quest, line:quest.stages[quest.index][2], last };
  }
  return {quests,offer};
}
