'use strict';
// Shared DOM, bilingual copy and lifetime helpers. Each scene owns its listeners.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const stage = $('#stage'), sheet = $('#sheet');
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const state = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem('maison.' + key)) ?? fallback; }
    catch { return fallback; }
  },
  put(key, value) {
    try { localStorage.setItem('maison.' + key, JSON.stringify(value)); return true; }
    catch { return false; }
  }
};
let lang = state.get('lang','zh');
const T = (zh,en) => lang === 'zh' ? zh : en;
const label = pair => T(...pair);
const art = (type,n) => `art/${type}-${n}.webp`;
const pic = (type,n,alt='') => `<img draggable="false" src="${art(type,n)}" alt="${alt}">`;
const escapeText = str => String(str).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const head = (title, detail='', kicker='') => `<div class="scenehead">${kicker?`<p class="kicker">${kicker}</p>`:''}
  <h2>${title}</h2>${detail?`<p>${detail}</p>`:''}</div>`;
const scene = (name, contents) => {
  stage.innerHTML = `<div class="scene ${name}">${contents}</div>`;
};
let life = new AbortController();
function on(target,event,fn,options={}) {
  target.addEventListener(event,fn,{...options,signal:life.signal});
}
function cleanup(fn) { life.signal.addEventListener('abort',fn,{once:true}); }
function later(fn,ms) {
  const id = setTimeout(fn,ms);
  cleanup(()=>clearTimeout(id));
}
function loop(fn) {
  const signal = life.signal;
  let id;
  const tick = t => {
    if (!signal.aborted && fn(t)!==false) id=requestAnimationFrame(tick);
  };
  id=requestAnimationFrame(tick);
  cleanup(()=>cancelAnimationFrame(id));
}
let notice;
function toast(msg) {
  const node=$('#toast');
  node.textContent=msg;
  node.classList.add('visible');
  clearTimeout(notice);
  notice=setTimeout(()=>node.classList.remove('visible'),2800);
}
function modal(html, name='') {
  sheet.className=name;
  sheet.innerHTML=`<button class="close" aria-label="${T('关闭','Close')}"><svg viewBox="0 0 20 20"><path d="M3 3l14 14M17 3L3 17"/></svg></button>${html}`;
  $('.close',sheet).onclick=()=>sheet.close();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop=0;
}
sheet.addEventListener('click',e=>{
  if(e.target===sheet && (e.offsetX<0||e.offsetY<0||e.offsetX>sheet.clientWidth||e.offsetY>sheet.clientHeight)) sheet.close();
});
function urlFor(section, data) {
  const url = new URL(location.href);
  url.hash=section+'?'+new URLSearchParams({...data,lang});
  return url.href;
}
async function copyLink(url,button) {
  try {
    await navigator.clipboard.writeText(url);
    button.textContent=T('链接已复制','Link copied');
  } catch {
    let field = $('.manual-copy',button.parentElement);
    if(!field) {
      field=document.createElement('input');
      field.readOnly=true;
      field.className='manual-copy';
      field.setAttribute('aria-label',T('复制此链接','Copy this link'));
      button.parentElement.append(field);
    }
    field.value=url;
    field.select();
    try { if(document.execCommand('copy')) button.textContent=T('链接已复制','Link copied'); } catch {}
  }
}
function canvasDownload(canvas,name) {
  canvas.toBlob(blob=>{
    if(!blob) return toast(T('无法导出图片，请重试','Please try exporting again.'));
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download=name+'.png';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  },'image/png');
}
async function imageFile(src) {
  const img=new Image();
  img.src=src;
  await img.decode();
  return img;
}

// A quiet original waltz. The ride switches to two site-hosted tracks.
const sound = (() => {
  let ctx, mix, bed, timer, enabled=false, next=0, step=0, local;
  let mounted=false, wasPlaying=false, track=1;
  const chords=[[48,55,59,64],[45,52,55,60],[41,48,52,57],[43,50,55,59],
                [40,47,52,55],[45,52,55,60],[41,48,52,57],[43,50,53,59]];
  const tune=[76,0,74,72,0,67,69,0,0,72,0,71,69,0,65,67,0,69,67,0,0,0,62,65,
              67,0,71,74,0,76,72,0,0,69,0,64,65,0,69,72,0,76,74,0,71,67,0,0];
  function init() {
    if(ctx || !(window.AudioContext||window.webkitAudioContext)) return;
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    mix=ctx.createGain(); mix.gain.value=.48;mix.connect(ctx.destination);
    bed=ctx.createGain();bed.gain.value=0;bed.connect(mix);
    const echo=ctx.createDelay();echo.delayTime.value=.38;
    const feedback=ctx.createGain();feedback.gain.value=.23;
    bed.connect(echo);echo.connect(feedback);feedback.connect(echo);feedback.connect(mix);
  }
  function note(hz,t,duration,volume,out=mix,shape='sine') {
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type=shape; osc.frequency.value=hz;
    gain.gain.setValueAtTime(.00001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+.018);
    gain.gain.exponentialRampToValueAtTime(.00001,t+duration);
    osc.connect(gain);gain.connect(out);osc.start(t);osc.stop(t+duration+.01);
  }
  function play() {
    if(!enabled||local||!ctx) return;
    if(next<ctx.currentTime) next=ctx.currentTime+.035;
    while(next<ctx.currentTime+.25) {
      const i=step%6,chord=chords[Math.floor(step/6)%8];
      const key=chord[[0,1,2,3,2,1][i]];
      const f=n=>440*2**((n-69)/12);
      note(f(key),next,3,i===0 ? .18 : .082,bed);
      note(f(key)*2.003,next,.82,.018,bed,'triangle');
      const lead=tune[step%48];
      if(lead) {
        note(f(lead),next+.026,2.7,.115,bed);
        note(f(lead)*2.008,next+.031,1.2,.024,bed);
      }
      next+=.423+Math.sin(step*.33)*.012; step++;
    }
  }
  function update() {
    const btn=$('#sound');
    btn.setAttribute('aria-pressed',enabled);
    btn.title=mounted?(enabled?T('关闭骑行声音','Mute ride audio'):T('开启骑行声音','Play ride audio'))
      :(enabled?T('关闭音乐','Mute music'):T('播放音乐','Play music'));
    btn.setAttribute('aria-label',btn.title);
  }
  function toggle(value) {
    init();
    if(!ctx) return;
    enabled=value??!enabled;
    ctx.resume();
    clearInterval(timer);
    bed.gain.setTargetAtTime(enabled && !local ? .86 : 0,ctx.currentTime,.08);
    if(local) {
      if(enabled) local.play().catch(err=>{
        if(err.name==='AbortError'||!mounted) return;
        enabled=false;update();toast(T('轻触右上角播放音乐','Tap the music control to play.'));
      });
      else {local.pause();stopHooves();}
    } else if(enabled) {
      next=ctx.currentTime+.03;
      play(); timer=setInterval(play,130);
    }
    update();
  }
  // Keep the footfalls quiet independently of the music and square sounds.
  const rideLevel=.44*.90;
  const hoofLevel=.025;
  let trackNode,trackGain,foley,loading;
  const activeHooves=new Set();
  function prepareRideAudio(){
    init();
    if(!ctx)return;
    if(!foley&&!loading){
      loading=fetch('audio/winter.wav')
        .then(response=>response.arrayBuffer())
        .then(data=>ctx.decodeAudioData(data))
        .then(decoded=>{foley=decoded;})
        .catch(()=>{loading=null;});
    }
    try{
      trackNode=ctx.createMediaElementSource(local);
      trackGain=ctx.createGain();
      trackGain.gain.value=rideLevel;
      trackNode.connect(trackGain).connect(ctx.destination);
    }catch{
      local.volume=rideLevel;
    }
  }
  function stopHooves(){
    if(!ctx)return;
    for(const source of activeHooves)source.stop(ctx.currentTime+.015);
    activeHooves.clear();
  }
  function hoofbeat(index,pace,weight){
    if(!ctx||!mounted||!enabled||!foley||ctx.state!=='running')return;
    const pair=Math.floor(index/2),second=index%2===1;
    const side=(pair%2?1:-1)*(second&&pace>.5?-1:1);
    const rand=(a,b)=>a+(b-a)*Math.random();
    const take=2*Math.floor(Math.random()*4)+(second?1:0);
    const intensity=(.69+.31*weight)*(.97+.13*pace);
    const src=ctx.createBufferSource();
    src.buffer=foley;
    src.playbackRate.value=rand(.946,1.044)+.036*pace;
    const gain=ctx.createGain();
    gain.gain.value=hoofLevel*(second ? .56 : .76)*intensity*rand(.89,1.06);
    src.connect(gain);
    if(ctx.createStereoPanner){
      const panner=ctx.createStereoPanner();
      panner.pan.value=side*rand(.19,.34);
      gain.connect(panner).connect(mix);
    }else gain.connect(mix);
    activeHooves.add(src);
    src.onended=()=>activeHooves.delete(src);
    src.start(ctx.currentTime+.004,.45*take,.444);
  }
  function rideMusic() {
    if(mounted)return;
    wasPlaying=enabled;
    mounted=true;
    local = new Audio('audio/0'+track+'.mp3');
    prepareRideAudio();
    local.onended=nextTrack;
    toggle(true);
  }
  function nextTrack() {
    if(!mounted||!local)return;
    track=3-track;
    local.src='audio/0'+track+'.mp3';
    toggle(true);
  }
  function leaveRide(){
    if(!mounted)return;
    mounted=false;
    if(local){local.pause();local.onended=null;}
    stopHooves();
    trackNode?.disconnect();
    trackGain?.disconnect();
    trackNode=trackGain=null;
    local=null;
    toggle(wasPlaying);
  }
  function effect(type) {
    init(); if(!ctx) return;
    if(ctx.state==='suspended') ctx.resume();
    const t=ctx.currentTime;
    if(type==='rip'||type==='splash'||type==='paper') {
      const len=type==='splash'?.56:.12;
      const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*len),ctx.sampleRate),data=b.getChannelData(0);
      for(let n=0;n<data.length;n++) data[n]=(Math.random()*2-1)*(1-n/data.length)**2*(type==='rip'?(.6+.42*Math.sin(n/78)):1);
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      source.buffer=b;filter.type='bandpass';
      filter.frequency.value=type==='splash'?640:type==='paper'?900:1700+Math.random()*2300;
      gain.gain.value=type==='rip'?.38:.55;
      source.connect(filter);filter.connect(gain);gain.connect(mix);source.start();
      if(type==='splash') [510,740,640,810].forEach((hz,i)=>note(hz,t+i*.065,.16,.055));
    } else {
      (type==='win'?[523,659,784,1046]:type==='coin'?[1396,2093]:[880,1318])
        .forEach((hz,i)=>note(hz,t+i*.096,type==='win'?1.8:.75,.092));
    }
  }
  return {toggle,rideMusic,nextTrack,leaveRide,hoofbeat,effect,update,get enabled(){return enabled;}};
})();
$('#sound').onclick=()=>sound.toggle();
