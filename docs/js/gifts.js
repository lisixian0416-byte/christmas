'use strict';
const collection=[
  ['宾利车钥匙','Bentley key fob'],['徕卡 M 系列相机','Leica M camera'],
  ['iPhone 18 Pro Max','iPhone 18 Pro Max'],['翡翠绿腕表','Emerald dress watch'],
  ['黑色菱格手袋','Quilted evening bag'],['金色水晶香水','Crystal parfum'],
  ['深蓝头戴耳机','Midnight headphones'],['玳瑁太阳镜','Tortoiseshell sunglasses'],
  ['单钻戒指','Solitaire diamond ring'],['小牛皮旅行包','Leather weekender'],
  ['红漆金尖钢笔','Lacquer fountain pen'],['红丝绒高跟鞋','Velvet heels'],
  ['胡桃木音箱','Walnut speaker'],['黑檀三角钢琴','Ebony grand piano'],
  ['银色铝镁行李箱','Silver travel case'],['珍珠钻石耳坠','Pearl drop earrings'],
  ['鎏金瓷茶壶','Gilded porcelain teapot'],['手工珠宝匣','Handmade jewel chest']
];
function freshDeck(){
  const order=collection.map((_,i)=>i);
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  return {order,count:0};
}
let deck=state.get('gifts',null);
if(!Array.isArray(deck?.order)||deck.order.length!==collection.length||
   new Set(deck.order).size!==collection.length||deck.order.some(n=>!Number.isInteger(n)||!collection[n])||
   !Number.isInteger(deck.count)||deck.count<0||deck.count>collection.length)deck=freshDeck();
function presents(){
  const complete=deck.count===collection.length;
  const choices=[0,2,4,1,3];
  const image=i=>i===4?art('icon',3):art('item',i);
  scene('grotto',head(complete?T('圣诞礼物集齐了','All eighteen are yours'):T('树下的礼物','Under the Tree'),
    complete?T('打开收藏，重温每一份惊喜。','Revisit every surprise in your collection.'):T('选一个盒子，亲手撕开包装纸。','Pick a parcel and tear away the wrapping.'))+
    `<div class="gifts-row">${complete?'':choices.map((j,i)=>`<button class="wrapped box${i}" data-box="${j}" aria-label="${T('选择礼物','Choose gift')} ${i+1}">
      <img alt="" src="${image(j)}"></button>`).join('')}</div>
      <div class="actions gift-actions"><button class="outline" id="collection">${T('我的礼物','My gifts')}　${deck.count} / 18</button>
      ${complete?`<button class="btn" id="again">${T('再玩一轮','New collection')}</button>`:''}</div>`);
  if(complete)$('#again').onclick=()=>{deck=freshDeck();state.put('gifts',deck);presents();};
  $('#collection').onclick=()=>{
    const list=deck.order.slice(0,deck.count);
    modal(`<h2>${T('我的礼物','My gifts')}</h2>${!list.length?`<p>${T('树下的第一份礼物还等着你。','Your first present is waiting under the tree.')}</p>`:''}
      <div class="prizes">${list.map(i=>`<figure>${pic('gift',i)}<figcaption>${label(collection[i])}</figcaption></figure>`).join('')}</div>
      <p class="kicker">${deck.count} / 18</p>`,'shelf');
  };
  $$('.wrapped').forEach(el=>el.onclick=()=>unwrap(el.querySelector('img'),Number(el.dataset.box)));
}
async function unwrap(item,index){
  if(deck.count>=18)return;
  const stageLife=life.signal;
  const prize=deck.order[deck.count];
  modal(`<p class="kicker">MAISON NOËL</p><h2 id="open-title">${T('滑动撕开包装纸','Swipe to tear the paper')}</h2>
    <div class="gift-float" data-style="${index}">
      <button class="unwrapped" disabled aria-label="${T('打开盒子','Open box')}">
        <span class="basebox">MAISON NOËL</span><span class="lid"></span>
      </button>
      <canvas id="wrap" width="420" height="420"></canvas>
      <div class="gift-result">${pic('gift',prize)}</div>
    </div>
    <div id="unwrap-bottom">
      <progress max="100" value="0" aria-label="${T('撕纸进度','Unwrapping progress')}"></progress>
      <button class="textlink" id="strip">${T('帮我撕开','Tear it for me')}</button>
    </div>`,'unwrap');
  const c=$('#wrap'),g=c.getContext('2d',{willReadFrequently:true}),title=$('#open-title');
  const container=$('.gift-float'),box=$('.unwrapped'),bar=$('progress',sheet);
  try{await item.decode();}catch{return;}
  if(stageLife.aborted||!c.isConnected)return;
  g.drawImage(item,0,0,420,420);
  // Count opaque samples only, so dragging through air never tears a parcel.
  function visible(){
    const a=g.getImageData(0,0,420,420).data;
    let count=0;
    for(let i=3;i<a.length;i+=76)if(a[i]>115)count++;
    return count;
  }
  const total=visible();
  let last=null,stamp=0,ready=false,opened=false;
  function finish(){
    if(ready||!c.isConnected)return;
    ready=true;
    bar.value=100;
    sound.effect('paper');
    container.classList.add('bare');
    title.textContent=T('轻点盒盖，揭晓礼物','Tap the lid to open');
    $('#unwrap-bottom').innerHTML=`<button class="btn" id="open-box">${T('打开盒子','Open box')}</button>`;
    box.disabled=false;
    $('#open-box').onclick=box.onclick;
    $('#open-box').focus({preventScroll:true});
  }
  function tear(x,y){
    g.globalCompositeOperation='destination-out';
    g.beginPath();
    for(let j=0;j<=24;j++){
      const r=36+Math.random()*16,t=j*Math.PI/12;
      g.lineTo(x+r*Math.cos(t),y+r*Math.sin(t));
    }
    g.closePath();g.fill();
  }
  function swipe(e){
    if(!last||ready)return;
    const rect=c.getBoundingClientRect();
    const x=(e.clientX-rect.left)*420/rect.width,y=(e.clientY-rect.top)*420/rect.height;
    const from=last.x==null?{x,y}:last;
    const steps=Math.max(1,Math.ceil(Math.hypot(x-from.x,y-from.y)/15));
    for(let i=1;i<=steps;i++)tear(from.x+(x-from.x)*i/steps,from.y+(y-from.y)*i/steps);
    last={x,y};
    if(e.timeStamp-stamp>55||e.type==='pointerdown'){
      const previous=bar.value;
      bar.value=clamp((1-visible()/total)*133,0,100);
      if(bar.value>previous+.3) {
        sound.effect('rip');
        const shred=document.createElement('i');
        shred.className='scrap';shred.style.cssText=`left:${x/4.2}%;top:${y/4.2}%;--a:${Math.random()*120-60}px`;
        container.append(shred);shred.onanimationend=()=>shred.remove();
      }
      stamp=e.timeStamp;
      if(bar.value>=100)finish();
    }
  }
  c.onpointerdown=e=>{
    c.setPointerCapture(e.pointerId);last={};swipe(e);
  };
  c.onpointermove=swipe;
  c.onpointerup=c.onpointercancel=()=>{
    last=null;if(visible()/total<.25)finish();
  };
  $('#strip').onclick=e=>{
    e.currentTarget.disabled=true;
    let n=0;
    function run(){
      if(!c.isConnected||ready||!sheet.open)return;
      for(let j=0;j<7;j++)tear(n%2?420-70*j:70*j,n*60);
      bar.value=Math.min(100,++n*14);
      sound.effect('rip');
      if(n<8)later(run,80);else finish();
    }
    run();
  };
  box.onclick=()=>{
    if(!ready||opened||deck.order[deck.count]!==prize)return;
    opened=true;deck.count++;
    state.put('gifts',deck);
    container.classList.add('revealed');
    sound.effect('win');
    title.textContent=label(collection[prize]);
    $('#unwrap-bottom').innerHTML=`<p>${T('已收藏','Collected')}　${deck.count} / 18</p>
      <button class="btn" id="done">${deck.count===18?T('查看全部礼物','See all gifts'):T('再选一份','Choose another')}</button>`;
    $('#done').onclick=()=>{sheet.close();if(deck.count===18)$('#collection').click();};
    presents();
  };
}

const houses=[
  {name:['露西的客厅','Lucie’s salon'],hint:['壁炉边有一只猫。','Look near the cat by the fireplace.'],x:84,y:58},
  {name:['安德烈的厨房','André’s kitchen'],hint:['看看铜锅下方的柜门。','Try the cabinet under the copper pans.'],x:23,y:78},
  {name:['诺亚的玩具屋','Noah’s toy room'],hint:['木马旁的胡桃夹子守着什么？','Check the nutcracker beside the rocking horse.'],x:62,y:56}
];
const toys=[['围巾小熊','Teddy bear'],['乐高积木城堡','LEGO castle'],['芭比晚礼服娃娃','Barbie doll'],['复古小火车','Toy train'],['烂苹果','Rotten apple'],['烂香蕉','Rotten banana']];
const santaModel={house:0,bags:state.get('stockings',[null,null,null])};
function stockings(){
  const s=santaModel,n=s.house,h=houses[n],present=s.bags[n],total=s.bags.filter(k=>k!==null).length;
  scene('stockings',head(T('圣诞老人的小助手','Santa’s Little Helper'),
    total===3?T('三户都收到了礼物，平安夜快乐！','Three stockings filled. Merry Christmas Eve!'):
    T('在房间里找到红色圣诞袜，再放入一件小礼物。','Find the red stocking and tuck a surprise inside.'))+`
      <div class="actions houses">${houses.map((house,i)=>`<button class="chip ${i===n?'active':''}" data-home="${i}">${s.bags[i]!=null?'✓ ':''}${label(house.name)}</button>`).join('')}</div>
      <div class="house-window" tabindex="0" aria-label="${T('左右滑动查看房间','Pan to explore')}">
        <div class="room"><img class="parlour" src="${art('home',n)}" alt="${label(h.name)}">
          <button class="find-sock" aria-label="${T('找到圣诞袜','Christmas stocking')}" style="left:${h.x}%;top:${h.y}%">
          ${present!=null?pic('item',8+present):''}${pic('item',14)}</button>
        </div>
      </div>
      <div class="search-info"><p class="pan-hint">${T('左右滑动探索房间','Swipe sideways to explore')}</p>
        <div class="actions"><span>${T('已送达','Delivered')}　${total} / 3</span>
        ${total===3?`<button class="outline" id="replay">${T('再送一轮','Play again')}</button>`:
          present===null?`<button class="outline" id="clue">${T('给我提示','Hint')}</button>`:
          `<button class="btn" id="more">${T('下一家','Next house')}</button>`}
        </div>
      </div>`);
  const win=$('.house-window'), sock=$('.find-sock');
  const center=()=>win.scrollLeft=(win.scrollWidth-win.clientWidth)/2;
  $('.parlour').onload=center;
  center();
  $$('.houses button').forEach((btn,i)=>btn.onclick=()=>{s.house=i;stockings();});
  if($('#replay'))$('#replay').onclick=()=>{
    s.bags=[null,null,null];s.house=0;state.put('stockings',s.bags);stockings();
  };
  if($('#clue'))$('#clue').onclick=()=>{
    toast(label(h.hint));sock.classList.add('found');
    win.scrollTo({left:win.scrollWidth*h.x/100-win.clientWidth/2,behavior:reduced.matches?'auto':'smooth'});
  };
  const next=()=>{s.house=s.bags.indexOf(null);if(s.house<0)s.house=0;stockings();};
  if($('#more'))$('#more').onclick=next;
  sock.onclick=()=>{
    if(present!==null){
      modal(`<h2>${label(h.name)}</h2><div class="toy-done">${pic('item',present+8)}</div><p>${label(toys[present])}</p>`);
      return;
    }
    sound.effect('chime');
    modal(`<h2>${T('往袜子里放什么？','What goes inside?')}</h2>
      <p>${label(h.name)}</p>
      <div class="toy-list">${toys.map((t,i)=>`<button>${pic('item',i+8)}<span>${label(t)}</span></button>`).join('')}</div>`);
    $$('.toy-list button').forEach((b,i)=>b.onclick=()=>{
      s.bags[n]=i;state.put('stockings',s.bags);
      sound.effect('win');stockings();
      modal(`<h2>${total===2?T('派送完成！','All three delivered!'):T('礼物已放好','Stocking filled')}</h2>
        <div class="toy-done">${pic('item',i+8)}</div>
        <p>${label(h.name)} · ${label(toys[i])}</p>
        <p>${i<4?T('明早会有一声惊喜的欢呼。','There’ll be a happy shout in the morning.'):T('看来明早有人要捏着鼻子拆礼物了！','Someone might need a nose clip tomorrow!')}</p>
        <div class="actions"><button class="btn" id="next-door">${total===2?T('回到房间','Back to the room'):T('去下一家','Next house')}</button></div>`);
      $('#next-door').onclick=()=>{sheet.close();if(total!==2)next();};
    });
  };
}
