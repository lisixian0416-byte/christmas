// Run with node tests/check.mjs. No package installation is needed.
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {Script,createContext} from 'node:vm';

const asset=p=>'docs/'+p.split('?')[0];
const read=p=>readFileSync(asset(p),'utf8');
const file=p=>assert.ok(statSync(asset(p)).size>0,p);
const doc=read('index.html');
const scripts=Array.from(doc.matchAll(/<script defer src="([^"]+)"/g),m=>m[1]);
assert.equal(scripts.length,8);
for(const [,path] of doc.matchAll(/(?:href|src)="([^"]+)"/g))file(path);
for(const css of ['base.css','scenes.css']){
  const text=read(css);
  for(const [,path] of text.matchAll(/url\(([^)]+)\)/g))file(path);
  assert.equal(text.split('{').length,text.split('}').length);
}
for(const [kind,total] of Object.entries({gift:18,item:16,icon:8,scene:4,dish:16,home:3,pine:3})){
  for(let i=0;i<total;i++)file('art/'+kind+'-'+i+'.webp');
}
for(const name of ['trail','ride','reindeer','hand','unwrapping','paris-border','square','lettering'])file('art/'+name+'.webp');
for(const n of [1,2])file('audio/0'+n+'.mp3');

// Load the actual scripts with minimal DOM placeholders, without launching a browser.
const stub={addEventListener(){},querySelector(){return stub;},querySelectorAll(){return [];}};
const ctx=createContext({URL,URLSearchParams,AbortController,document:stub,window:stub,
  location:{href:'https://example.org/christmas/#dinner'},matchMedia:()=>({matches:false})});
for(const path of scripts){
  let code=read(path);
  if(path.endsWith('main.js'))code=code.replace(/\nnavigate\(\);\s*$/,'');
  new Script(code,{filename:path}).runInContext(ctx);
}
const evaluate=code=>new Script(code).runInContext(ctx);
assert.equal(evaluate('chapters.length'),7);
assert.equal(evaluate('new Set(chapters.map(x=>x[0])).size'),7);
assert.equal(evaluate('collection.length'),18);
assert.equal(evaluate('new Set(collection.map(label)).size'),18);
assert.equal(evaluate('houses.length'),3);
assert.equal(evaluate('toys.length'),6);
assert.equal(evaluate('courses.length'),7);
assert.equal(evaluate('dishes.length'),16);
assert.equal(evaluate('courses.every(c=>c[1].every(i=>dishes[i]?.length===2))'),true);
assert.equal(evaluate('courses.map(c=>c[0][1]).join(",")'),'Starter,Soup,Main 1,Main 2,Main 3,Side,Dessert');
assert.equal(evaluate('courses.map(c=>c[0][0]).join(",")'),'冷盘,汤品,主菜 1,主菜 2,主菜 3,配菜,甜品');
const valid=evaluate('validPlan');
const migrate=evaluate('restoreDishes');
assert.ok(valid([1,3,7,6,8,10,14]));
assert.ok(!valid([1,3,7,7,9,10,14]));
assert.ok(!valid([1,3,7,11,12,14,15]));
assert.ok(!valid([1,3]));
assert.deepEqual([...migrate([1,3,7,11,12,14,15])],[1,3,7,null,null,11,12]);
assert.deepEqual([...migrate([1,3,7,6,null,11,12])],[1,3,7,6,null,11,12]);
let menus=0;
function checkMenus(p=[]){
  if(p.length===7){
    assert.ok(valid(p));
    assert.deepEqual([...migrate(p)],p);
    menus++;
  }else{
    for(const food of options[p.length])if(!p.includes(food))checkMenus([...p,food]);
  }
}
const options=evaluate('courses.map(c=>c[1])');
checkMenus();
assert.equal(menus,1728);

// Portrait, landscape and panoramic photos must fit without stretching.
const frame=evaluate('widePrint');
const crop=evaluate('exposure'),hit=evaluate('ornamentContains');
assert.equal(frame.displayW/frame.displayH,frame.width/frame.height);
assert.ok(frame.height-frame.insetY-frame.pictureH > frame.insetY*3);
for(const [w,h] of [[500,2100],[600,600],[2000,1024],[9000,763],[1080,1920]]){
  for(const z of [1,1.3,2,3]){
    for(const pos of [-1,0,.5,1,2]){
      const box=crop(w,h,z,w*pos,h*pos);
      assert.ok(box.x>=0&&box.y>=0&&box.x+box.sw<=w+1e-7&&box.y+box.sh<=h+1e-7);
      assert.ok(Math.abs(box.sw/box.sh-99/62)<1e-7);
    }
  }
}
for(const angle of [-.116,0,.116]){
  const c=Math.cos(angle),s=Math.sin(angle),item={kind:5,angle};
  for(const x of [-80,80])for(const y of [-64,64])assert.ok(hit(item,x*c-y*s,x*s+y*c));
  assert.ok(!hit(item,0,70));
}
// Test world-space tracking on desktop, tablet and phone aspect ratios.
const project=evaluate('projectRoot'),depth=evaluate('forestDepth'),inverse=evaluate('distanceAtRow');
for(const [width,height] of [[1363,936],[768,1024],[390,844],[844,390]]){
  for(const lane of [-1.15,0,1.15]){
    const view={width,height,horizon:Math.round(.55*height),focal:Math.min(width*1.18,height*1.04),lane};
    for(const velocity of [0,evaluate('walkSpeed'),evaluate('trotSpeed')]){
      let prev=0;
      for(let i=0;i<180;i++){
        const path=velocity*i/60;
        const root=project(4,depth(28,path,102),view);
        // Positive movement shifts the track down, never back up.
        if(i>0)assert.ok(velocity?root.y>prev:root.y===prev);
        assert.ok(Math.abs(inverse(root.y,view)+path-28)<1e-8);
        prev=root.y;
      }
    }
    const draws=[];
    const fakeCanvas={getContext:t=>t==='webgl'?null:{fillRect(){},drawImage(...args){draws.push(args);}}};
    const draw=evaluate('snowRenderer')(fakeCanvas,{width:1024,height:1024});
    const sample=d=>{
      draws.length=0;
      draw(view,d);
      return draws.findLast(call=>call[1]===0&&call[3]===1024)[2];
    };
    const still=sample(0);
    assert.equal(still,sample(0));
    assert.notEqual(still,sample(.5));
    assert.ok(Math.abs(still-sample(19.2))<1e-8);
  }
}
for(let i=0;i<1000;i++){
  const order=evaluate('freshDeck().order');
  assert.equal(order.length,18);
  assert.equal(new Set(order).size,18);
  assert.ok(order.every(x=>x>=0&&x<18));
}
const unicode='圣诞快乐，Joyeux Noël ! 🎄 # & + ?';
ctx.greeting=unicode;
const card=new URL(evaluate('urlFor("letter",{m:greeting})'));
assert.equal(new URLSearchParams(card.hash.split('?')[1]).get('m'),unicode);
assert.equal(card.search,'');
assert.equal(card.pathname,'/christmas/');
assert.equal(card.hash.split('?')[0],'#letter');
assert.equal(evaluate('escapeText("<a>&")'),'&lt;a&gt;&amp;');
evaluate("lang='en'");
assert.equal(evaluate("T('祝福','Best wishes')"),'Best wishes');
assert.equal(evaluate('new Set(collection.map(label)).size'),18);
const invite=new URL(evaluate('urlFor("invitation",{food:"0.3.6.9.7.11.14",where:greeting})'));
assert.equal(invite.pathname,'/christmas/');
const plan=new URLSearchParams(invite.hash.split('?')[1]);
assert.equal(plan.get('lang'),'en');
assert.equal(plan.get('where'),unicode);
assert.equal(plan.get('food'),'0.3.6.9.7.11.14');
// Simulate a walk, transition to a trot, pause and steer on different displays.
const move=evaluate('advanceRide'),pose=evaluate('riderPose');
const calm=evaluate('walkSpeed'),brisk=evaluate('trotSpeed');
for(const fps of [30,60,120]){
  const m=evaluate('ridingMotion()'),hits=[];
  const simulate=(secs,fast,paused)=>{
    for(let frame=0;frame<fps*secs;frame++){
      move(m,1/fps,fast,paused,Math.sin(frame*.013),n=>hits.push(n));
      const here=pose(m,0,false);
      assert.ok(Math.abs(here.swing)<.31);
      assert.ok(Math.abs(here.wristY)<.08);
      assert.ok(Math.abs(here.neckY)<.06);
    }
  };
  simulate(10,false,false);
  const walked=m.path,contacts=hits.length;
  assert.ok(Math.abs(walked-10*calm)<.3);
  assert.ok(contacts>=27&&contacts<=29);
  simulate(2,false,true);
  assert.equal(walked,m.path);
  assert.equal(contacts,hits.length);
  simulate(10,true,false);
  assert.ok(Math.abs(m.path-walked-10*brisk)<1.5);
  assert.ok(hits.length-contacts>=57&&hits.length-contacts<=60);
  assert.ok(hits.every((n,i)=>n===i));
}
const samples=readFileSync('docs/audio/winter.wav');
assert.equal(samples.toString('ascii',0,4),'RIFF');
assert.equal(samples.readUInt32LE(24),44100);
assert.equal(samples.readUInt16LE(22),1);
assert.equal(samples.length-44,Math.round((8*.45)*44100)*2);
for(let i=0;i<8;i++){
  const from=i*.45;
  const begin=44+2*Math.round(from*44100);
  assert.ok(samples.subarray(begin,begin+11025).some(n=>n>0));
}

// Check the live sound routing and independently timed sample slices. No
// audio hardware or web server is needed to capture these scheduling calls.
const scheduled=[],gains=[];
class MockAudio{
  play(){return Promise.resolve();}
  pause(){}
}
class SoundNode{
  connect(target){return target;}
  disconnect(){}
}
class MockContext{
  currentTime=0;
  state='running';
  resume(){}
  createMediaElementSource(){return new SoundNode();}
  createGain(){
    const node=new SoundNode();
    node.gain={value:0,setTargetAtTime(){}};
    gains.push(node.gain);
    return node;
  }
  createDelay(){return Object.assign(new SoundNode(),{delayTime:{value:0}});}
  decodeAudioData(){return Promise.resolve(samples);}
  createBufferSource(){
    return Object.assign(new SoundNode(),{playbackRate:{value:0},start:(...a)=>scheduled.push(a),stop(){}});
  }
}
Object.assign(ctx,{Audio:MockAudio,fetch:async()=>({arrayBuffer:async()=>samples}),
  clearInterval,window:{AudioContext:MockContext}});
stub.setAttribute=()=>{};
const bus=evaluate('sound');
bus.rideMusic();
await new Promise(resolve=>setImmediate(resolve));
assert.ok(gains.some(g=>Math.abs(g.value-.396)<1e-7));
// Every hoof strike must trigger exactly one quiet snow contact at both paces.
for(const pace of [0,1]){
  for(let i=0;i<40;i++){
    const count=scheduled.length;
    bus.hoofbeat(i,pace,1);
    assert.equal(scheduled.length,count+1);
    const [time,offset,duration]=scheduled.at(-1);
    assert.equal(time,.004);
    assert.ok(offset>=0&&offset+duration<=3.6);
    const previous=(i%2 ? .56 : .76)*(.97+.13*pace);
    const ratio=gains.at(-1).value/previous;
    assert.ok(ratio>=.025*.89-1e-9&&ratio<=.025*1.06+1e-9);
  }
}
bus.toggle(false);
bus.hoofbeat(2,0,1);
assert.equal(scheduled.length,80);
bus.leaveRide();

// Exercise the actual fountain event handlers and animation with a virtual clock.
function testFountain(width=1440,height=900) {
  const effects=[], frames=[], splashes=[];
  const size=Math.min(194,Math.max(120,Math.min(height*.21,width*.36)));
  const coin={style:{},offsetWidth:size,classList:new Set(),contains:el=>el===coin,
    setPointerCapture(id){this.captured=id;},
    getBoundingClientRect:()=>({left:(width-size)/2,top:height*.8-size,width:size,height:size})};
  const zone={append:el=>splashes.push(el),clientHeight:height,
    getBoundingClientRect:()=>({left:0,top:0,width,height})};
  const form={style:{}}, input={blur(){}}, engraved={classList:{toggle(){}}};
  const elements={'.projectile':coin,'.trevi':zone,'.wish-form':form,'#wish':input,'.engraved':engraved,button:{}};
  const context=createContext({$:key=>elements[key],T:zh=>zh,head:()=>'',scene(){},
    document:{createElement:()=>({style:{}})},matchMedia:()=>({matches:true}),
    sound:{effect:name=>effects.push(name)},performance:{now:()=>0},
    loop:fn=>frames.push(fn),later:fn=>fn(),clamp:evaluate('clamp'),reduced:{matches:false}});
  new Script(read('js/post.js')+'\nfountain();').runInContext(context);
  const event=(x,y,t,mods={})=>({clientX:x,clientY:y,timeStamp:t,
    pointerId:1,pointerType:'mouse',button:0,buttons:1,isPrimary:true,target:coin,preventDefault(){},...mods});
  function land(){
    assert.deepEqual(effects,['coin']);
    assert.equal(frames.length,1);
    let peak=0;
    for(let ms=0;ms<2400;ms+=16){
      const done=frames[0](ms)===false;
      assert.doesNotMatch(coin.style.transform,/NaN|Infinity/);
      const [,y]=coin.style.transform.match(/translate3d\([^,]+,([^p]+)px/);
      peak=Math.min(peak,Number(y));
      if(done)break;
    }
    assert.deepEqual(effects,['coin','splash']);
    assert.equal(splashes.length,1);
    assert.match(form.innerHTML,/再许一个愿/);
    assert.ok(coin.hidden && !form.inert);
    const [,x,y]=splashes[0].style.cssText.match(/left:([\d.]+)px;top:([\d.]+)px/);
    assert.ok(x>0 && x<width && y>.8*height && y<height);
    return {peak,x:Number(x)};
  }
  return {coin,zone,input,form,engraved,effects,event,land};
}
{
  const {coin,zone,event,effects,land}=testFountain();
  coin.onpointerdown(event(0,0,0));
  zone.onpointermove(event(9,-24,23));
  assert.deepEqual(effects,['coin']); // No text or release required.
  zone.onpointerup(event(100,-450,60));
  coin.onclick();
  const fast=land();
  const slow=testFountain();
  slow.input.value='岁岁平安';
  slow.input.oninput();
  assert.equal(slow.engraved.textContent,slow.input.value);
  slow.coin.onpointerdown(event(0,0,0));
  for(let i=1;i<=12;i++)slow.zone.onpointermove(event(-i*2,-i*5,i*45));
  const gentle=slow.land();
  assert.ok(fast.peak<gentle.peak && fast.x>720 && gentle.x<720);
}
{
  const {coin,zone,event,effects,land}=testFountain();
  zone.onpointermove(event(0,0,0,{buttons:0}));
  zone.onpointermove(event(0,-80,10,{buttons:0,target:zone}));
  assert.equal(effects.length,0); // Merely passing through the coin.
  zone.onpointermove(event(0,0,100,{buttons:0}));
  zone.onpointermove(event(-75,-320,280,{buttons:0,target:zone}));
  assert.ok(land().x<720);
}
for(const method of ['held','release','short','tap','wheel','keyboard','form','touch']){
  const {coin,zone,form,event,effects,land}=testFountain(390,844);
  coin.onpointerdown(event(0,0,0));
  zone.onpointermove(event(0,-90,25,{pointerId:2}));
  coin.onpointercancel(event(0,0,30));
  assert.equal(effects.length,0);
  if(method==='wheel'){
    const scroll={deltaX:0,deltaY:-60,deltaMode:0};
    coin.onwheel(event(0,0,40,{...scroll,ctrlKey:true}));
    assert.equal(effects.length,0);
    coin.onwheel(event(0,0,60,scroll));
  }else if(method==='keyboard')coin.onclick();
  else if(method==='form')form.onsubmit(event(0,0,40));
  else{
    const pointerType=method==='touch'?'touch':'mouse';
    coin.onpointerdown(event(0,0,40,{pointerType}));
    if(method==='held')zone.onpointermove(event(0,-26,1100));
    if(method==='touch')zone.onpointermove(event(12,-49,75,{pointerType}));
    if(method==='short')zone.onpointermove(event(1,-8,80));
    if(['short','tap','release'].includes(method))
      zone.onpointerup(event(0,method==='release'?-250:method==='short'?-8:0,94,{buttons:0}));
  }
  land();
}
console.log('Pass: coin gestures and landings, instant-print crops and corners, gait timing / audio scheduling, assets, script loading, 7 routes, 1,000 unique decks, 1,728 dinner menus, ground motion and root projection at 4 sizes, bilingual text and shared links.');
