'use strict';
const rideState={paused:reduced.matches,fast:false};
// A walk alternates individual legs. In a trot the diagonal pair lands
// almost together, followed by a suspension phase. Time is in seconds.
const walkSpeed=1.0, trotSpeed=4.25;
function ridingMotion(fast=false){
  return {
    path:0, turn:0, strike:0, pace:fast?1:0, energy:0,
    lampAngle:0, lampRate:0, lastLane:0, laneRate:0, lift:0, liftRate:0
  };
}
function advanceRide(motion,dt,fast,paused,lane,impact){
  const m=motion;
  if(paused||dt<=0)return;
  m.pace+=((fast?1:0)-m.pace)*(1-Math.exp(-dt*2.3));
  m.energy+=(1-m.energy)*(1-Math.exp(-dt*3.5));
  const velocity=m.energy*(walkSpeed+(trotSpeed-walkSpeed)*m.pace);
  const frequency=m.energy*(.705+.785*m.pace);
  m.path+=dt*velocity;
  m.turn+=dt*frequency;
  // A one-way counter prevents duplicate contacts during a change of pace.
  while(true){
    const second=m.strike%2===1;
    const when=.06+Math.floor(m.strike/2)*.5+(second ? .212-.165*m.pace : 0);
    if(m.turn<when)break;
    impact(m.strike,m.pace,m.energy);
    m.liftRate+=(second ? .16 : .29)*(1+m.pace*.52);
    m.strike++;
  }
  const phase=m.turn*2*Math.PI;
  const rate=(lane-m.lastLane)/dt;
  const steering=clamp((rate-m.laneRate)/dt,-3,3);
  m.lastLane=lane;
  m.laneRate=rate;
  // A damped, driven pendulum hangs off the grip. Integrate in small
  // steps to maintain the same response on 30 Hz and 120 Hz displays.
  const sub=Math.ceil(dt*120);
  for(let i=0;i<sub;i++){
    const h=dt/sub;
    const force=m.energy*((1.05+4.8*m.pace)*Math.sin(phase-.37)+.64*Math.sin(2*phase))-.72*steering;
    m.lampRate+=(force-23.5*Math.sin(m.lampAngle)-3.9*m.lampRate)*h;
    m.lampAngle+=m.lampRate*h;
    m.liftRate+=(-322*m.lift-20*m.liftRate)*h;
    m.lift+=m.liftRate*h;
  }
}

function riderPose(m,steer,still){
  const phase=2*Math.PI*m.turn;
  const strength=still?0:m.energy;
  const stride=Math.sin(phase-.55);
  const roll=Math.sin(phase-1.18);
  // Small asymmetries in the stance keep left and right steps distinct.
  const compression=.81*Math.cos(2*phase-.96)+.19*Math.cos(4*phase-1.42);
  const nod=compression+.1*Math.sin(phase*1.013)+.045*Math.sin(phase*.41);
  return {
    neckX:strength*(.014-.004*m.pace)*stride + steer*.038,
    neckY:strength*((.023+.014*m.pace)*nod+m.lift*.32),
    neckRoll:strength*(.017*roll+.003*Math.sin(2*phase))+steer*.041,
    approach:1+strength*.012*Math.cos(2*phase-1.87),
    wristY:strength*((.015+.014*m.pace)*Math.cos(2*phase-2.15)+.009*stride+.58*m.lift),
    elbow:strength*(-.021*Math.sin(phase-1.52)+(.009+.007*m.pace)*Math.sin(2*phase-1.32)),
    swing:strength*m.lampAngle
  };
}

// Draw the hanging lantern behind the gloved hand with its own grip pivot.
// The two paths follow the transparent space around the photographed handle.
let lanternMask;
function lanternPaths(){
  if(!lanternMask){
    const edge='M264 1024 L268 797 L287 747 L297 683 L296 540 L319 490 L322 472 L341 462 L375 448 L452 424 L475 354 L482 337 L574 337 L574 1024 Z';
    const lamp=new Path2D(edge);
    const arm=new Path2D(edge);
    arm.rect(0,0,574,1024);
    lanternMask={lamp,arm};
  }
  return lanternMask;
}
function drawLantern(ctx,img,pose,t,W,H) {
  const h=Math.min(H*.535,W*.59);
  const scale=h/img.height;
  const {lamp,arm}=lanternPaths();
  ctx.save();
  ctx.translate(-.036*h,H+(.039+pose.wristY)*h);
  ctx.scale(scale,scale);
  ctx.rotate(pose.elbow);
  ctx.translate(0,-img.height);
  ctx.save();
  ctx.translate(418,351);
  ctx.rotate(pose.swing-pose.elbow);
  ctx.translate(-418,-351);
  // Fill the short hidden portions of the metal hoop under the fingers.
  ctx.lineWidth=8;ctx.strokeStyle='#4f3525';ctx.beginPath();
  ctx.moveTo(331,475);ctx.quadraticCurveTo(333,432,354,410);
  ctx.moveTo(478,357);ctx.lineTo(446,342);ctx.stroke();
  ctx.save();
  ctx.clip(lamp);
  ctx.drawImage(img,0,0);
  ctx.restore();
  const glow=ctx.createRadialGradient(436,766,0,436,766,359);
  glow.addColorStop(0,'#fff8b7aa');
  glow.addColorStop(.2,'#ffac4388');
  glow.addColorStop(.53,'#ff8a2866');
  glow.addColorStop(1,'#fc6e1300');
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=.68+.16*Math.sin(12.7*t)+.09*Math.sin(21*t);
  ctx.fillStyle=glow;ctx.fillRect(65,395,742,742);
  ctx.restore();
  ctx.clip(arm,'evenodd');
  ctx.drawImage(img,0,0);
  ctx.restore();
}

// Positions in the forest are in metres. Projection is relative to the moving rider.
function ride(){
  const r=rideState;
  sound.rideMusic();
  scene('ride',`
    <img class="polar-sky" src="art/ride.webp" alt="" draggable="false">
    <div class="snow-plane" aria-hidden="true"><canvas id="tracks"></canvas></div>
    <canvas id="arctic" aria-label="${T('第一人称驯鹿骑行','First-person reindeer ride')}" tabindex="0"></canvas>
    <div class="ride-copy"><h2>${T('极夜漫游','Arctic Twilight')}</h2>
      <p>${T('左右滑动或按方向键，沿着雪道前进。','Drag sideways or use the arrow keys to steer.')}</p></div>
    <div class="ride-panel">
      <button id="go" class="outline"></button>
      <button id="speed" class="outline"></button>
      <button id="track" class="outline">${T('切换音乐','Switch music')}</button>
    </div>`);
  const c=$('#arctic'),ctx=c.getContext('2d'),keys=new Set();
  const active=life.signal;
  let W,H,F,horizon,offset=0,target=0,pointer=null;
  const go=$('#go'),speed=$('#speed');
  function sync(){
    go.textContent=r.paused?T('开始骑行','Ride'):T('暂停','Pause');
    speed.textContent=r.fast?T('慢行','Walk'):T('小跑','Trot');
  }
  sync();
  go.onclick=()=>{r.paused=!r.paused;sync();};
  speed.onclick=()=>{r.fast=!r.fast;r.paused=false;sync();};
  $('#track').onclick=sound.nextTrack;
  const resize=()=>{
    const d=Math.min(devicePixelRatio,1.65,2020/c.clientWidth);
    W=c.width=Math.round(c.clientWidth*d);
    H=c.height=Math.round(c.clientHeight*d);
    F=Math.min(W*1.18,H*1.04);
    horizon=Math.round(H*trailView.horizon);
  };
  resize();on(window,'resize',resize);
  on(window,'keydown',e=>{
    if(e.key.startsWith('Arrow')){keys.add(e.key);e.preventDefault();}
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();go.click();}
  });
  on(window,'keyup',e=>keys.delete(e.key));
  on(window,'blur',()=>keys.clear());
  c.onpointerdown=e=>{
    c.setPointerCapture(e.pointerId);pointer=[e.clientX,target];
  };
  c.onpointermove=e=>{
    if(pointer)target=clamp(pointer[1]+(e.clientX-pointer[0])*5/c.clientWidth,-1.15,1.15);
  };
  c.onpointerup=c.onpointercancel=()=>pointer=null;
  const files=['trail','reindeer','hand','pine-0','pine-1','pine-2'];
  let atlas,drawRoad;
  Promise.all(files.map(id=>imageFile('art/'+id+'.webp'))).then(img=>{
    if(active.aborted)return;
    atlas=img;
    drawRoad=snowRenderer($('#tracks'),img[0]);
  });
  const period=102;
  const trees=Array.from({length:82},(_,i)=>{
    const side=i%2?1:-1;
    return {
      x:side*(3.5+Math.random()*5.5),
      origin:1+i*period/82+Math.random()*.98,
      height:4+Math.random()*5.8,which:3+i%3
    };
  });
  const flakes=Array.from({length:340},()=>({
    x:(Math.random()-.5)*24,y:(Math.random()-.5)*14,z:1+Math.random()*25,s:.004+Math.random()*.016
  }));
  const motion=ridingMotion(r.fast);
  let last=0;
  function paint(now){
    if(active.aborted)return false;
    if(!drawRoad||now-last<12)return;
    const dt=last?Math.min(.07,(now-last)/1000):0;last=now;
    const t=now/1000;
    if(keys.has('ArrowLeft'))target=clamp(target-dt*1.5,-1.15,1.15);
    if(keys.has('ArrowRight'))target=clamp(target+dt*1.5,-1.15,1.15);
    if(keys.has('ArrowUp')&&!r.fast)speed.click();
    if(keys.has('ArrowDown')&&r.fast)speed.click();
    offset+=(target-offset)*Math.min(1,dt*3);
    const previousPath=motion.path;
    advanceRide(motion,dt,r.fast,r.paused,offset,sound.hoofbeat);
    const path=motion.path,travel=path-previousPath;
    const pose=riderPose(motion,clamp(target-offset,-1,1),reduced.matches);
    const center=W*.5,axis=horizon;
    const view={width:W,height:H,horizon,focal:F,lane:offset};
    drawRoad(view,path);
    ctx.clearRect(0,0,W,H);
    for(const tree of trees)tree.z=forestDepth(tree.origin,path,period);
    trees.sort((a,b)=>b.z-a.z);
    for(const tree of trees){
      const {scale,x,y}=projectRoot(tree.x,tree.z,view);
      const img=atlas[tree.which];
      const h=tree.height*scale;
      // Branches must clear the lane, even when steering near the verge.
      const w=Math.min(h*img.width/img.height,(Math.abs(tree.x)-1.95)*2*scale);
      if(x+w*.5<0||x-w*.5>W||tree.z>77)continue;
      ctx.globalAlpha=clamp((77-tree.z)/39,0,1);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(w,w*.078);
      const shadow=ctx.createRadialGradient(0,0,0,0,0,.55);
      shadow.addColorStop(0,'#102548a8');
      shadow.addColorStop(1,'#19325b00');
      ctx.fillStyle=shadow;
      ctx.fillRect(-.55,-.55,1.1,1.1);
      ctx.restore();
      ctx.drawImage(img,x-w*.5,y-h,w,h);
    }
    drawRest();
    function drawRest(){
      ctx.globalAlpha=1;
      const deer=atlas[1],hand=atlas[2];
      const dh=Math.min(H*.58,W*.72),dw=dh*deer.width/deer.height;
      ctx.save();
      ctx.translate(W*.52+pose.neckX*dh,H+dh*(.062+pose.neckY));
      ctx.rotate(pose.neckRoll);
      ctx.scale(pose.approach,pose.approach);
      ctx.drawImage(deer,-dw/2,-dh,dw,dh);
      ctx.restore();
      drawLantern(ctx,hand,pose,t,W,H);
      for(const flake of flakes){
        flake.z-=travel;flake.y+=dt*.48;
        if(flake.y>7)flake.y-=14;
        if(flake.z<.38){flake.z+=25;flake.y=(Math.random()-.5)*14;}
        const scale=F/flake.z;
        const x=center+(flake.x-offset+Math.sin(t*.55+flake.y)*.55)*scale;
        const y=axis+flake.y*scale;
        if(x<0||x>W||y<0||y>H)continue;
        ctx.fillStyle=`rgba(234,242,255,${Math.min(.72,flake.z*.062)})`;
        ctx.beginPath();ctx.arc(x,y,Math.min(6,scale*flake.s),0,7);ctx.fill();
      }
    }
  }
  loop(paint);
  later(()=>$('.ride-copy')?.classList.add('subtle'),4800);
}
