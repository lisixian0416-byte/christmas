'use strict';
const post={message:'',email:'',stamp:false,sealed:false,side:0};
// Graded flecks, long paper fibres and shallow pits on a repeatable cotton stock.
let paperPattern;
function paper() {
  if(paperPattern) return paperPattern;
  const c=document.createElement('canvas'), g=c.getContext('2d');
  c.width=c.height=460;
  const pixels=g.createImageData(460,460);
  for(let p=0;p<pixels.data.length;p+=4){
    const d=(Math.random()+Math.random()-1)*47;
    pixels.data.set([241+d,227+d,197+d,255],p);
  }
  g.putImageData(pixels,0,0);
  for(let i=0;i<10000;i++){
    const x=Math.random()*460,y=Math.random()*460;
    g.beginPath();g.moveTo(x,y);
    g.lineTo(x+Math.random()*6-3,y+Math.random()*7-3.5);
    g.strokeStyle=Math.random()<.44?'#89613232':'#fffdea91';
    g.lineWidth=Math.random()*1.3;g.stroke();
  }
  paperPattern='url('+c.toDataURL('image/png')+')';
  return paperPattern;
}
function postcard(visitor=false) {
  const data=visitor?{message:(params.get('m')||'').slice(0,220),stamp:true,sealed:true,side:1,email:''}:post;
  const link=()=>urlFor('letter',{m:data.message});
  const title=visitor?T('一封给你的圣诞来信','A Christmas letter for you'):T('写一张圣诞贺卡','A Christmas Card');
  function draw(){
    const ready=data.sealed;
    const detail=ready?(visitor?T('轻触火漆，拆开来信','Break the seal to read your letter.'):T('左右拖动信封，查看正反两面','Drag to turn the envelope over.')):
      (visitor?'':T('写下祝福，贴上邮票，再用火漆封缄。','Write a message, add a stamp and seal it with wax.'));
    const mail='mailto:'+encodeURIComponent(data.email).replace('%40','@')+
      '?subject='+encodeURIComponent(T('一封圣诞贺卡','A card for you this Christmas'))+'&body='+
      encodeURIComponent(T('有一封圣诞来信等你拆开。','Open your Christmas letter here.')+'\n\n'+link());
    scene('post-office',head(title,detail,'La Poste de Noël')+`
      <div class="letter-wrap">
        <div class="stationery ${ready?'sealed':'writing'}" style="--angle:${data.side*180}deg">
          <div class="paper address">
            <button type="button" aria-label="${T('贴邮票','Add stamp')}" ${ready?'disabled':''} class="stamp-slot ${data.stamp?'stamped':''}">${data.stamp?pic('icon',2):'+'}</button>
            <img src="art/lettering.webp" alt="Merry Christmas" class="ink">
            ${ready?`<div class="delivery">${escapeText(data.email||T('致亲爱的你','Especially for you'))}</div>`:
              visitor?'<div class="message read"></div>':
              `<textarea class="message" maxlength="220" aria-label="${T('圣诞祝福','Message')}" placeholder="${T('亲爱的，愿你平安喜乐……','Dear friend, this Christmas I wish you…')}"></textarea>`}
            <div class="paper-foot">✧　MAISON NOËL　✧</div>
          </div>
          <div class="paper reverse">
            <div class="fold left"></div><div class="fold right"></div>
            <div class="fold bottom"></div><div class="fold flap"></div>
            ${ready?`<button class="wax" aria-label="${T('拆开火漆','Break the wax seal')}">${pic('item',15)}</button>`:''}
          </div>
        </div>
      </div>
      <div class="post-controls">
        ${visitor?`<div class="actions">
          ${ready?`<button class="btn" id="read">${T('拆开贺卡','Read the card')}</button>`:''}
          <a class="outline" href="#card">${T('我也写一封','Write a card')}</a></div>`:ready?`
          <div class="actions">
            <button id="turn" class="outline">${T('翻转','Turn over')}</button>
            <button id="copy" class="outline">${T('复制贺卡链接','Copy card link')}</button>
            <a id="email" href="${escapeText(mail)}" class="btn">${T('打开邮件发送','Open email draft')}</a>
          </div>
          <button id="edit" class="textlink">${T('重新编辑','Edit card')}</button>
          <small>${T('链接包含祝福语。请在邮件应用中确认发送。','The link contains your message. Confirm sending in your mail app.')}</small>`:`
          <label class="to"><span>${T('收件邮箱','Email')}</span><input id="address" type="email" autocomplete="email" maxlength="150" placeholder="${T('仅分享链接时可留空','Optional for link sharing')}"></label>
          <div class="actions">
            <button id="stamp" class="outline">${data.stamp?T('✓ 已盖邮戳','✓ Stamped'):T('贴邮票 · 盖邮戳','Add postage')}</button>
            <button id="seal" class="btn">${T('火漆封缄','Seal with wax')}</button>
          </div>`}
      </div>`);
    $('.stationery').style.setProperty('--paper',paper());
    if(!ready) {
      $('.stamp-slot').style.visibility=visitor?'hidden':'visible';
      if(visitor){
        $('.message').textContent=data.message;
        $('.stationery').classList.add('opening');
        return;
      }
      const message=$('textarea.message'),email=$('#address');
      message.value=data.message;email.value=data.email;
      message.oninput=()=>data.message=message.value;
      email.oninput=()=>data.email=email.value.trim();
      const stamp=()=>{
        data.stamp=true;
        const slot=$('.stamp-slot');
        slot.innerHTML=pic('icon',2);
        slot.classList.remove('stamped');
        void slot.offsetWidth;
        slot.classList.add('stamped');
        $('#stamp').textContent=T('✓ 已盖邮戳','✓ Stamped');
        sound.effect('paper');
      };
      $('.stamp-slot').onclick=$('#stamp').onclick=stamp;
      $('#seal').onclick=()=>{
        if(!data.message.trim()){message.focus();toast(T('先写下一句祝福吧','Write your greeting first.'));return;}
        if(!email.reportValidity()) return;
        if(!data.stamp) stamp();
        data.sealed=true; data.side=1;
        draw();$('.stationery').classList.add('closing');
        sound.effect('paper');later(()=>sound.effect('chime'),660);
      };
    } else {
      const env=$('.stationery');
      let start,dragged=false;
      function turn() {
        data.side+=1;
        env.style.setProperty('--angle',data.side*180+'deg');
        sound.effect('paper');
      }
      env.onpointerdown=e=>{
        if(e.target.closest('.wax')||e.button!==0) return;
        start=e.clientX;dragged=false;
        env.setPointerCapture(e.pointerId);
        env.classList.remove('closing');
        env.style.transition='none';
      };
      env.onpointermove=e=>{
        if(start==null)return;
        const deg=(e.clientX-start)*260/env.clientWidth;
        if(Math.abs(deg)>4)dragged=true;
        env.style.setProperty('--angle',data.side*180+deg+'deg');
      };
      env.onpointerup=env.onpointercancel=e=>{
        if(start==null)return;
        env.style.transition='';
        if(dragged && Math.abs(e.clientX-start)>env.clientWidth*.18) {
          data.side+=Math.sign(e.clientX-start);sound.effect('paper');
        }
        start=null;
        env.style.setProperty('--angle',data.side*180+'deg');
      };
      function open(){
        sound.effect('paper');
        data.sealed=false;data.side=0;
        draw();$('.stationery').classList.add('opening');
      }
      $('.wax').onclick=open;
      if(visitor) $('#read').onclick=open;
      else {
        $('#turn').onclick=turn;$('#edit').onclick=open;
        $('#copy').onclick=e=>copyLink(link(),e.currentTarget);
      }
    }
  }
  draw();
}

const wishes={text:''};

// Distances are CSS pixels. Use the direction of the stroke even if the
// browser only delivered a single pointermove before the mouse left the coin.
function coinStroke(start, point, size, velocityStart=start) {
  const dx=point.x-start.x, dy=point.y-start.y;
  const seconds=Math.max(20,point.t-velocityStart.t)/1000;
  const distance=Math.hypot(dx,dy);
  const follow=Math.min(1, size*.36/Math.max(1,distance));
  const vx=(point.x-velocityStart.x)/seconds, vy=(point.y-velocityStart.y)/seconds;
  const upward=-dy>Math.abs(dx)*.42;
  const flick=upward && -dy>=Math.max(12,size*.09) && vy<=-280;
  const lift=upward && -dy>=size*.28;
  return {vx,vy,x:dx*follow,y:dy*follow,distance,flick,lift};
}

function fountain(){
  const hint=matchMedia('(hover: hover) and (pointer: fine)').matches
    ? T('鼠标停在金币上，向上一甩就能抛出。也可以直接点击。','Rest the pointer on the coin and flick up, or simply click it.')
    : T('按住金币向上轻甩，或轻点抛出。','Flick the coin upwards or tap to toss it.');
  scene('trevi',head(T('罗马许愿池','The Trevi Fountain'),hint,'Fontana di Trevi')+`
    <div class="water" aria-hidden="true"></div>
    <div class="toss-zone">
      <button type="button" class="projectile" draggable="false" aria-label="${T('抛出金币','Toss the coin')}">
        ${[-2,-1,0,1,2].map(z=>`<span class="coin-rim" style="--z:${z}px"></span>`).join('')}
        <span class="coin-face"><span class="engraved"></span></span><span class="coin-back"></span>
      </button>
    </div>
    <form class="wish-form">
      <label for="wish" class="kicker">${T('我的新年愿望（选填）','My New Year’s wish (optional)')}</label>
      <div><input id="wish" maxlength="36" placeholder="${T('刻在金币上，或在心里默许……','Engrave it or wish in silence…')}" autocomplete="off">
      <button class="btn">${T('抛出金币','Toss coin')}</button></div>
    </form>`);
  const zone=$('.trevi'),coin=$('.projectile'),form=$('.wish-form'),input=$('#wish');
  input.value=wishes.text;
  input.oninput=()=>{
    wishes.text=input.value;
    $('.engraved').textContent=wishes.text;
    $('.engraved').classList.toggle('long',wishes.text.length>14);
  };
  input.oninput();
  let gesture=null, hover=null, flying=false;
  function toss(vx,vy,offX=0,offY=0){
    if(flying)return;
    flying=true;
    gesture=hover=null;
    input.blur();
    coin.style.transform='none';
    coin.classList.add('airborne');
    const plane=zone.getBoundingClientRect(),box=coin.getBoundingClientRect();
    const originX=box.left-plane.left+box.width/2,originY=box.top-plane.top+box.height/2;
    const w=plane.width,h=plane.height;
    // Ballistic motion in screen coordinates. Positive Y points down.
    const x0=originX+offX, y0=originY+offY;
    const speed=clamp(-vy/1000,.18,2.3);
    const g=1.82*h;
    const goalY=h*(.907-.032*speed);
    const up=Math.min(Math.sqrt(2*g*Math.max(0,y0-.11*h)), h*(.57+.26*speed));
    const duration=(up+Math.sqrt(up*up+2*g*(goalY-y0)))/g;
    const side=clamp(vx/Math.max(650,Math.abs(vy)),-1.5,1.5);
    const dx=clamp(side*up*.55,(w*.07-x0)/duration,(w*.93-x0)/duration);
    const start=performance.now(), endX=x0+duration*dx;
    coin.style.transform=`translate(${offX}px,${offY}px)`;
    form.style.opacity='0';form.inert=true;
    loop(now=>{
      const u=clamp((now-start)/(duration*(reduced.matches?350:1000)),0,1);
      const t=duration*u;
      const x=x0+dx*t-originX,y=y0-up*t+.5*g*t*t-originY;
      const angle=reduced.matches?0:u*(3+Math.round(2*speed))*360;
      coin.style.transform=`translate3d(${x}px,${y}px,0) scale(${1-.91*u}) rotateZ(${dx*.085*u}deg) rotateX(${angle}deg) rotateY(${angle*.375}deg)`;
      if(u>=1){
        coin.hidden=true;
        const splash=document.createElement('div');
        splash.className='splash';
        splash.style.cssText=`left:${endX}px;top:${goalY}px`;
        splash.innerHTML='<i></i><i></i><i></i>'+Array.from({length:17},(_,i)=>
          `<b style="--x:${(Math.random()-.5)*110}px;--y:${-Math.random()*49-10}px;animation-delay:${(i%5)*.019}s"></b>`).join('');
        zone.append(splash);
        later(()=>{
          form.inert=false;form.style.opacity='1';
          form.innerHTML=`<div class="wish-done"><p role="status">${T('愿望已落入特雷维喷泉。愿它在新年成真。','Your coin is in the fountain. May your wish come true.')}</p><button type="button" class="outline">${T('再许一个愿','Wish again')}</button></div>`;
          $('button',form).onclick=()=>{wishes.text='';fountain();};
        },440);
        sound.effect('splash');
        return false;
      }
    });
    sound.effect('coin');
  }
  form.onsubmit=e=>{e.preventDefault();toss((Math.random()-.5)*260,-915);};
  const point=e=>({x:e.clientX,y:e.clientY,t:e.timeStamp});
  const launch=s=>toss(s.vx,s.vy,s.x,s.y);
  coin.onpointerdown=e=>{
    if(flying||gesture||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    hover=null;
    const start=point(e);
    gesture={start,id:e.pointerId,size:coin.offsetWidth,trail:[start]};
    // The scene also receives moves and releases if capture is unavailable.
    try{coin.setPointerCapture?.(e.pointerId);}catch(error){
      if(error.name!=='NotFoundError')throw error;
    }
  };
  // A short rest arms a hands-free mouse flick. Moving straight across the
  // page to the text field or navigation should never spend a wish.
  function glide(e) {
    if(e.pointerType!=='mouse'||e.buttons){hover=null;return;}
    const p=point(e);
    const start=hover && p.t-hover.t>=75 ? {x:hover.x,y:hover.y,t:p.t-20} : hover?.start;
    if(start && p.t-start.t<=175){
      const stroke=coinStroke(start,p,coin.offsetWidth);
      if(stroke.flick && stroke.y<=-26)return launch(stroke);
    }
    hover=coin.contains(e.target)?{...p,start}:null;
  }
  function move(e,released=false){
    if(flying)return;
    if(!gesture){
      if(!released)glide(e);
      return;
    }
    if(e.pointerId!==gesture.id)return;
    // Position follows the whole drag. Speed comes from the latest motion,
    // so holding the coin still before a flick doesn't weaken the throw.
    const {start,size,trail}=gesture, p=point(e);
    while(trail.length>1 && p.t-trail[0].t>90)trail.shift();
    let from=trail[0];
    if(p.t-from.t>90)from={...from,t:p.t-45};
    if(released && p.x===from.x && p.y===from.y)from=start;
    trail.push(p);
    const stroke=coinStroke(start,p,size,from);
    // A decisive upward stroke takes off immediately, before pointerup.
    if(stroke.flick||stroke.lift)return launch(stroke);
    if(released||(e.pointerType==='mouse' && !(e.buttons&1))){
      if(stroke.distance<6)return toss(0,-950);
      return launch(stroke);
    }
    coin.style.transform=`translate(${stroke.x}px,${stroke.y}px) rotateZ(${stroke.x*.15}deg)`;
  }
  zone.onpointermove=e=>move(e);
  zone.onpointerup=e=>move(e,true);
  zone.onpointerleave=()=>{hover=null;};
  coin.onpointercancel=coin.onlostpointercapture=e=>{
    if(gesture?.id!==e.pointerId)return;
    gesture=null;
    coin.style.transform='';
  };
  // Wheel direction varies with the OS's natural scrolling setting.
  let scroll=0, lastScroll=-Infinity;
  coin.onwheel=e=>{
    if(flying||gesture||e.ctrlKey||e.metaKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
    e.preventDefault();
    const unit=e.deltaMode===1?16:e.deltaMode===2?zone.clientHeight:1;
    if(e.timeStamp-lastScroll>140)scroll=0;
    scroll+=Math.abs(e.deltaY)*unit;
    lastScroll=e.timeStamp;
    if(scroll>=12)toss(e.deltaX*unit*5,-Math.min(1900,820+scroll*6));
  };
  coin.onclick=()=>toss(0,-950);
}
