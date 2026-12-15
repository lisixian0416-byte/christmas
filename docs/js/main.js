'use strict';
const chapters=[
  ['card','写张贺卡','Send a Card',()=>postcard()],
  ['wish','许个心愿','Make a Wish',()=>fountain()],
  ['tree','装饰圣诞树','Trim the Tree',()=>decorate()],
  ['gifts','拆开礼物','Open Gifts',()=>presents()],
  ['dinner','圣诞晚宴','Plan Dinner',()=>dinner()],
  ['santa','圣诞小助手','Help Santa',()=>stockings()],
  ['ride','骑上驯鹿','Reindeer Ride',()=>ride()]
];
const home=$('#square');
let route='', params, first=true;
function snow() {
  const canvas=$('#snow'), c=canvas.getContext('2d');
  let width,height,last=0;
  const dots=Array.from({length:Math.min(184,Math.ceil(innerWidth/7))},()=>({
    x:Math.random(),y:Math.random(),size:.4+Math.random()**3*2.25,
    speed:.009+.042*Math.random(),phase:Math.random()*20
  }));
  function size() {
    const dpr=Math.min(devicePixelRatio,2);
    width=home.offsetWidth; height=home.offsetHeight;
    canvas.width=width*dpr;canvas.height=height*dpr;
    c.setTransform(dpr,0,0,dpr,0,0);
  }
  size();
  on(window,'resize',size);
  if(reduced.matches) return;
  loop(t=>{
    if(t-last<28) return;
    const delta=Math.min((t-last)/1000,.06);last=t;
    c.clearRect(0,0,width,height);
    for(const p of dots) {
      p.y=(p.y+delta*p.speed)%1;
      const x=p.x*width+15*Math.sin(t*.0007+p.phase);
      c.beginPath();c.arc(x,p.y*height,p.size,0,Math.PI*2);
      c.fillStyle=`rgba(255,250,237,${.59+.24*Math.sin(p.phase+t*.002)})`;c.fill();
    }
  });
}
const stars=[[50,21.4,43],[50,44,23],[45,51,19],[55,59,27],[51,68,27],[41,75,24],[58,82,20],
  [34,84,16],[61,62,16],[47,39,15],[43,61,17],[54,74,24],[17,54,18],[81,64,24],[36,26,13],
  [30,18,21],[68,12,18],[64,23,13],[24,33,14],[77,29,17],[39,12,13],[46,81,20],[8,42,20],[91,34,23]];
$('#sparkles').innerHTML=stars.map(([x,y,w],i)=>`<i style="left:${x}%;top:${y}%;width:${w}px;translate:-50% -50%;animation-delay:${-i*.67}s"></i>`).join('');
function render() {
  life.abort();
  life = new AbortController();
  sheet.close();
  $('#toast').classList.remove('visible');
  document.documentElement.lang=T('zh-Hans','en');
  $$('.langs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang));
  if(route!=='ride') sound.leaveRide();
  sound.update();
  const active = chapters.find(a=>a[0]===route);
  const visitor = ['letter','invitation'].includes(route);
  const isHome = !active&&!visitor;
  $('#brand').hidden=!isHome;
  $('#return').hidden=isHome;
  $('#return span').textContent=T('圣诞广场','The Square');
  $('#brand').setAttribute('aria-label',T('圣诞广场首页','Maison Noël Home'));
  document.title='Maison Noël · '+(active?T(active[1],active[2]):T('圣诞快乐','Merry Christmas'));
  stage.hidden=isHome;
  home.hidden=!isHome;
  stage.replaceChildren();
  if(isHome){
    $('#choose').textContent=T('选择你的圣诞奇遇','Choose your Christmas adventure');
    $('h1 img').alt=T('圣诞快乐 · Merry Christmas','Merry Christmas');
    $('#chapters').innerHTML=chapters.map(([key,zh,en],i)=>
      `<a class="chapter" href="#${key}">${pic('icon',i)}<span>${T(zh,en)}</span></a>`).join('');
    $('a[href="#ride"]').addEventListener('click',e=>{
      if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey) sound.rideMusic();
    });
    snow();
  } else {
    if(route==='letter') postcard(true);
    else if(route==='invitation') dinner(true);
    else active[3]();
    stage.focus({preventScroll:true});
  }
  window.scrollTo(0,0);
}
function navigate(changeScene=true) {
  const [next,query]=location.hash.slice(1).split('?');
  params=new URLSearchParams(query);
  if(changeScene && ['letter','invitation'].includes(next) && ['zh','en'].includes(params.get('lang'))) lang=params.get('lang');
  route=next;
  if(!first&&!reduced.matches&&document.startViewTransition) {
    document.startViewTransition(render);
  } else {
    document.body.classList.toggle('entering',!first);
    render();
  }
  first=false;
}
function toSquare() {
  if(location.hash) location.hash='';
}
window.addEventListener('hashchange',()=>navigate());
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!sheet.open&&route&&!e.defaultPrevented) toSquare();
});
$('#brand').onclick=toSquare;
$('#return').onclick=toSquare;
$$('[data-lang]').forEach(b=>b.onclick=()=>{
  if(lang===b.dataset.lang) return;
  lang=b.dataset.lang;
  state.put('lang',lang);
  navigate(false);
});
navigate();
