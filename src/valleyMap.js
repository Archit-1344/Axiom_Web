import { extent, places, trails } from './valley.js';
import { homes } from './willowmere.js';

export function createValleyMap() {
  const panel=document.createElement('aside');
  panel.id='valleyMap';
  panel.innerHTML=`<div class="chart"><header>Willowmere <small>N ↑</small></header>
    <canvas width="1280" height="880" aria-label="Valley roads and landmarks"></canvas>
    <footer>▲ &nbsp; You &nbsp; &nbsp; ✦ &nbsp; Story destination &nbsp; &nbsp; ① ② ③ &nbsp; Journal tasks</footer></div>
    <div class="chartHint">M · Map &nbsp; J · Journal &nbsp; T · Wait 3h</div>`;
  document.getElementById('game').appendChild(panel);
  const canvas=panel.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const scale=Math.min(1210/(extent.east-extent.west),810/(extent.south-extent.north));
  const X=x=>640+(x-(extent.east+extent.west)/2)*scale;
  const Z=z=>440+(z-(extent.south+extent.north)/2)*scale;
  const background=document.createElement('canvas');
  background.width=canvas.width;
  background.height=canvas.height;
  const base=background.getContext('2d');
  base.fillStyle='#182d2c';
  base.fillRect(0,0,1280,880);
  base.lineCap='round';
  for (let j=0;j<12;j++) {
    base.strokeStyle='#28403a';
    base.lineWidth=2;
    base.beginPath();
    for (let i=0;i<1280;i+=5) base.lineTo(i,25+j*7+20*Math.sin(i/70+j*0.07)+0.002*(i-690)**2);
    base.stroke();
  }
  base.fillStyle='#43524b';
  for (const [x,z,w,d] of [[-32,-65,64,46],[-18,-79,36,14],[-6,-19,12,12]]) {
    base.fillRect(X(x),Z(z),w*scale,d*scale);
  }
  base.fillStyle='#92805e';
  for (const [x,z,a] of homes) {
    base.save();
    base.translate(X(x),Z(z));
    base.rotate(-a);
    base.fillRect(-4*scale,-3.5*scale,8*scale,7*scale);
    base.fillRect(-scale,3.5*scale,2*scale,scale);
    base.restore();
  }
  base.strokeStyle='#b4986c';
  base.lineWidth=6;
  for (const path of [...trails,[[0,9],[0,-74]],[[-24,-29],[-24,-49],[22,-49],[22,-29]]]) {
    base.beginPath();
    path.forEach(([x,z])=>base.lineTo(X(x),Z(z)));
    base.stroke();
  }
  base.font='31px Georgia';
  base.textAlign='center';
  base.lineWidth=9;
  base.strokeStyle='#182d2c';
  for (const [label,x,z] of places) {
    base.fillStyle='#f1c783';
    base.fillRect(X(x)-8,Z(z)-8,16,16);
    base.fillStyle='#fff1cc';
    base.strokeText(label,X(x),Z(z)+45);
    base.fillText(label,X(x),Z(z)+45);
  }
  function draw(x,z,yaw,destination,objectives) {
    if (!panel.classList.contains('open')) return;
    ctx.drawImage(background,0,0);
    ctx.fillStyle='#ffd16d';
    ctx.font='54px Georgia';
    ctx.textAlign='center';
    ctx.fillText('✦',X(destination.x),Z(destination.z)+14);
    objectives.forEach((goal,i)=>{
      if (!goal) return;
      ctx.fillStyle='#f5c986';
      ctx.beginPath();
      ctx.arc(X(goal.x),Z(goal.z),20,0,Math.PI*2);
      ctx.fill();
      ctx.fillStyle='#182d2c';
      ctx.font='bold 28px Georgia';
      ctx.fillText(i+1,X(goal.x),Z(goal.z)+9);
    });
    ctx.save();
    ctx.translate(X(x),Z(z));
    ctx.rotate(-yaw);
    ctx.beginPath();
    ctx.moveTo(0,-23);
    ctx.lineTo(14,14);
    ctx.lineTo(0,8);
    ctx.lineTo(-14,14);
    ctx.closePath();
    ctx.fillStyle='#72e6de';
    ctx.strokeStyle='#071819';
    ctx.lineWidth=4;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
  return { draw, toggle:()=>panel.classList.toggle('open'), remove:()=>panel.remove(),
    get open() { return panel.classList.contains('open'); } };
}
